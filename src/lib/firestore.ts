import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, limit, where, Timestamp } from "firebase/firestore";
import { db } from "./firebase";

export interface Material {
  id?: string;
  name: string;
  quantity: number;
  unit: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Consumption {
  id?: string;
  materialId: string;
  quantity: number;
  date: Timestamp;
  reason?: string;
  user?: string;
  createdAt: Timestamp;
}

export interface Movement {
  id?: string;
  materialId: string;
  type: "add" | "edit" | "consume" | "delete";
  quantity?: number;
  details?: string;
  user?: string;
  createdAt: Timestamp;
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
    materialId: docRef.id,
    type: "add",
    quantity: data.quantity,
    details: `إضافة مادة: ${data.name}`,
  });
  return docRef.id;
}

export async function getMaterials() {
  const snapshot = await getDocs(materialsCollection);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material));
}

export async function updateMaterial(id: string, data: Partial<Omit<Material, "id" | "createdAt" | "updatedAt">>) {
  const docRef = doc(db, "materials", id);
  await updateDoc(docRef, { ...data, updatedAt: Timestamp.now() });
  await addMovement({
    materialId: id,
    type: "edit",
    details: `تعديل مادة: ${data.name || ""}`,
  });
}

export async function deleteMaterial(id: string) {
  await deleteDoc(doc(db, "materials", id));
  await addMovement({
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
    await updateMaterial(data.materialId, { quantity: material.quantity - data.quantity });
  }
  await addMovement({
    materialId: data.materialId,
    type: "consume",
    quantity: data.quantity,
    details: `استهلاك: ${data.reason || ""}`,
    user: data.user,
  });
  return docRef.id;
}

export async function getConsumptions() {
  const snapshot = await getDocs(consumptionsCollection);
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

export async function getRecentMovements(limitCount = 10) {
  const q = query(movementsCollection, orderBy("createdAt", "desc"), limit(limitCount));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Movement));
}

// Helpers
export async function getMaterialById(id: string) {
  const snapshot = await getDocs(query(materialsCollection, where("__name__", "==", id)));
  if (!snapshot.empty) {
    return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Material;
  }
  return null;
}
