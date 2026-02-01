import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, limit, where, Timestamp, runTransaction } from "firebase/firestore";
import { db } from "./firebase";

export interface Material {
  id?: string;
  companyId: string;
  name: string;
  quantity: number;
  unit: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Consumption {
  id?: string;
  companyId: string;
  materialId: string;
  quantity: number;
  date: Timestamp;
  reason?: string;
  user?: string;
  createdAt: Timestamp;
}

export interface Movement {
  id?: string;
  companyId: string;
  materialId: string;
  type: "add" | "edit" | "consume" | "delete";
  quantity?: number;
  details?: string;
  user?: string;
  createdAt: Timestamp;
}

export interface Company {
  id?: string;
  name: string;
  createdAt: Timestamp;
}

// Companies
export const companiesCollection = collection(db, "companies");

export async function addCompany(name: string) {
  const docRef = await addDoc(companiesCollection, {
    name,
    createdAt: Timestamp.now(),
  });
  return docRef.id;
}

export async function deleteCompany(id: string) {
  await deleteDoc(doc(db, "companies", id));
}

export async function getCompanies() {
  const snapshot = await getDocs(query(companiesCollection, orderBy("createdAt", "desc")));
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Company));
}

export async function getCompanyByName(name: string) {
  const q = query(companiesCollection, where("name", "==", name), limit(1));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const d = snapshot.docs[0];
  return { id: d.id, ...d.data() } as Company;
}

export async function ensureCompany(name: string) {
  const existing = await getCompanyByName(name);
  if (existing?.id) return existing.id;
  return await addCompany(name);
}

// Materials
export const materialsCollection = collection(db, "materials");

export async function addMaterial(data: Omit<Material, "id" | "createdAt" | "updatedAt">) {
  const docRef = await addDoc(materialsCollection, {
    ...data,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  await addMovement({
    companyId: data.companyId,
    materialId: docRef.id,
    type: "add",
    quantity: data.quantity,
    details: `إضافة مادة: ${data.name}`,
  });
  return docRef.id;
}

export async function getMaterials(companyId?: string | null) {
  const q = companyId ? query(materialsCollection, where("companyId", "==", companyId)) : materialsCollection;
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material));
}

export async function updateMaterial(
  id: string,
  data: Partial<Omit<Material, "id" | "createdAt" | "updatedAt">>,
  companyId: string
) {
  const docRef = doc(db, "materials", id);
  await updateDoc(docRef, { ...data, updatedAt: Timestamp.now() });
  await addMovement({
    companyId,
    materialId: id,
    type: "edit",
    details: `تعديل مادة: ${data.name || ""}`,
  });
}

export async function addMaterialQuantity(id: string, quantityToAdd: number) {
  let companyId: string | null = null;
  await runTransaction(db, async (transaction) => {
    const materialRef = doc(db, "materials", id);
    const materialSnap = await transaction.get(materialRef);
    if (!materialSnap.exists()) {
      throw new Error("Material not found");
    }

    const material = materialSnap.data() as Material;
    companyId = material.companyId;
    const nextQuantity = (material.quantity || 0) + quantityToAdd;

    transaction.update(materialRef, {
      quantity: nextQuantity,
      updatedAt: Timestamp.now(),
    });
  });

  await addMovement({
    companyId: companyId || "",
    materialId: id,
    type: "edit",
    quantity: quantityToAdd,
    details: `إضافة كمية: +${quantityToAdd}`,
  });
}

export async function deleteMaterial(id: string) {
  const material = await getMaterialById(id);
  await deleteDoc(doc(db, "materials", id));
  await addMovement({
    companyId: material?.companyId || "",
    materialId: id,
    type: "delete",
    details: "حذف مادة",
  });
}

// Consumptions
export const consumptionsCollection = collection(db, "consumptions");

export async function addConsumption(data: Omit<Consumption, "id" | "createdAt">) {
  const docRef = await addDoc(consumptionsCollection, {
    ...data,
    createdAt: Timestamp.now(),
  });
  // Update material quantity
  const material = await getMaterialById(data.materialId);
  if (material) {
    await updateMaterial(data.materialId, { quantity: material.quantity - data.quantity }, data.companyId);
  }
  await addMovement({
    companyId: data.companyId,
    materialId: data.materialId,
    type: "consume",
    quantity: data.quantity,
    details: `استهلاك: ${data.reason || ""}`,
    user: data.user,
  });
  return docRef.id;
}

export async function getConsumptions(companyId?: string | null) {
  const q = companyId ? query(consumptionsCollection, where("companyId", "==", companyId)) : consumptionsCollection;
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Consumption));
}

// Movements
export const movementsCollection = collection(db, "movements");

export async function addMovement(data: Omit<Movement, "id" | "createdAt">) {
  await addDoc(movementsCollection, {
    ...data,
    createdAt: Timestamp.now(),
  });
}

export async function getRecentMovements(limitCount = 10, companyId?: string | null) {
  if (companyId) {
    // Avoid composite index requirement (where + orderBy) by sorting client-side.
    const snapshot = await getDocs(query(movementsCollection, where("companyId", "==", companyId)));
    const all = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Movement));
    return all
      .sort((a, b) => {
        const at = a.createdAt?.toMillis?.() ?? 0;
        const bt = b.createdAt?.toMillis?.() ?? 0;
        return bt - at;
      })
      .slice(0, limitCount);
  }

  const q = query(movementsCollection, orderBy("createdAt", "desc"), limit(limitCount));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Movement));
}

// Helpers
export async function getMaterialById(id: string) {
  const snapshot = await getDocs(query(materialsCollection, where("__name__", "==", id)));
  if (!snapshot.empty) {
    return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Material;
  }
  return null;
}
