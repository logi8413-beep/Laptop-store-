import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { STORE_INFO } from '../data/seedData';
import type { Competitor, OrderRecord, OrderStatus, Product } from '../types/store';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on nonexistent test doc still confirms live server reachability
    return true;
  }
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === STORE_INFO.adminEmail.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

function timestampToIso(value: unknown): string {
  if (value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export async function fetchProductsFromDb(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), orderBy('featured', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        sku: String(data.sku ?? ''),
        title: String(data.title ?? ''),
        brand: String(data.brand ?? ''),
        category: data.category,
        condition: data.condition,
        price: Number(data.price ?? 0),
        mrp: Number(data.mrp ?? 0),
        competitorPrice: Number(data.competitorPrice ?? 0),
        rating: Number(data.rating ?? 4.5),
        reviewCount: Number(data.reviewCount ?? 0),
        stock: Number(data.stock ?? 0),
        ram: String(data.ram ?? ''),
        storage: String(data.storage ?? ''),
        processor: String(data.processor ?? ''),
        display: String(data.display ?? ''),
        warrantyMonths: Number(data.warrantyMonths ?? 12),
        description: String(data.description ?? ''),
        imageUrl: String(data.imageUrl ?? ''),
        modelType: data.modelType ?? 'laptop',
        accentColor: String(data.accentColor ?? '#2563EB'),
        highlights: Array.isArray(data.highlights)
          ? data.highlights.slice(0, 6).map(String)
          : [],
        featured: Boolean(data.featured),
        createdBy: String(data.createdBy ?? ''),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      } as Product;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProductInDb(
  product: Omit<Product, 'createdAt' | 'updatedAt' | 'createdBy'>,
  adminUid: string,
): Promise<void> {
  const path = `products/${product.id}`;
  try {
    await setDoc(doc(db, 'products', product.id), {
      sku: product.sku,
      title: product.title,
      brand: product.brand,
      category: product.category,
      condition: product.condition,
      price: product.price,
      mrp: product.mrp,
      competitorPrice: product.competitorPrice,
      rating: product.rating,
      reviewCount: product.reviewCount,
      stock: product.stock,
      ram: product.ram,
      storage: product.storage,
      processor: product.processor,
      display: product.display,
      warrantyMonths: product.warrantyMonths,
      description: product.description,
      imageUrl: product.imageUrl,
      modelType: product.modelType,
      accentColor: product.accentColor,
      highlights: product.highlights.slice(0, 6),
      featured: product.featured,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductInDb(
  productId: string,
  patch: Partial<
    Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  >,
): Promise<void> {
  const path = `products/${productId}`;
  try {
    const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    const allowedKeys: (keyof typeof patch)[] = [
      'sku',
      'title',
      'brand',
      'category',
      'condition',
      'price',
      'mrp',
      'competitorPrice',
      'rating',
      'reviewCount',
      'stock',
      'ram',
      'storage',
      'processor',
      'display',
      'warrantyMonths',
      'description',
      'imageUrl',
      'modelType',
      'accentColor',
      'highlights',
      'featured',
    ];
    for (const k of allowedKeys) {
      if (patch[k] !== undefined) {
        cleanPatch[k] = k === 'highlights' && Array.isArray(patch[k])
          ? patch[k]!.slice(0, 6)
          : patch[k];
      }
    }
    await updateDoc(doc(db, 'products', productId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductFromDb(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createOrderInDb(
  order: Omit<OrderRecord, 'createdAt' | 'updatedAt' | 'source'>,
): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    await setDoc(doc(db, 'orders', order.id), {
      orderCode: order.orderCode,
      userId: order.userId,
      customerName: order.customerName,
      phone: order.phone,
      address: order.address,
      pincode: order.pincode,
      paymentMethod: order.paymentMethod,
      status: 'pending',
      totalAmount: order.totalAmount,
      itemCount: order.itemCount,
      itemsSummary: order.itemsSummary.slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrdersFromDb(
  userId: string,
  isAdmin: boolean,
): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
      : query(
          collection(db, path),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc'),
          limit(30),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orderCode: String(data.orderCode ?? ''),
        userId: String(data.userId ?? ''),
        customerName: String(data.customerName ?? ''),
        phone: String(data.phone ?? ''),
        address: String(data.address ?? ''),
        pincode: String(data.pincode ?? ''),
        paymentMethod: data.paymentMethod ?? 'COD',
        status: data.status ?? 'pending',
        totalAmount: Number(data.totalAmount ?? 0),
        itemCount: Number(data.itemCount ?? 1),
        itemsSummary: String(data.itemsSummary ?? ''),
        source: 'cloud',
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      } as OrderRecord;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusInDb(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCompetitorsFromDb(): Promise<Competitor[]> {
  const path = 'competitors';
  try {
    const q = query(collection(db, path), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        area: String(data.area ?? ''),
        distanceKm: Number(data.distanceKm ?? 0),
        warrantyMonths: Number(data.warrantyMonths ?? 0),
        avgDiscountPercent: Number(data.avgDiscountPercent ?? 0),
        hasOnlineStore: Boolean(data.hasOnlineStore),
        hasCod: Boolean(data.hasCod),
        has3dPreview: Boolean(data.has3dPreview),
        strength: String(data.strength ?? ''),
        gap: String(data.gap ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCompetitorInDb(
  competitor: Competitor,
  adminUid: string,
): Promise<void> {
  const path = `competitors/${competitor.id}`;
  try {
    await setDoc(doc(db, 'competitors', competitor.id), {
      name: competitor.name,
      area: competitor.area,
      distanceKm: competitor.distanceKm,
      warrantyMonths: competitor.warrantyMonths,
      avgDiscountPercent: competitor.avgDiscountPercent,
      hasOnlineStore: competitor.hasOnlineStore,
      hasCod: competitor.hasCod,
      has3dPreview: competitor.has3dPreview,
      strength: competitor.strength,
      gap: competitor.gap,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
