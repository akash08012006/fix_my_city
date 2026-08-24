import { MongoClient, ObjectId } from "mongodb";
import fs from "fs";
import path from "path";

import { UserProfile, Complaint } from "./types";

interface DbUser extends UserProfile {
  password?: string;
}

const LOCAL_DB_PATH = path.join(process.cwd(), "local_db.json");

// Helper to load local fallback DB
function getLocalDb() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const initialDb = { users: [], complaints: [] };
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initialDb, null, 2));
    return initialDb;
  }
  try {
    return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, "utf-8"));
  } catch (e) {
    return { users: [], complaints: [] };
  }
}

function saveLocalDb(data: any) {
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2));
}

let mongoClient: MongoClient | null = null;
let isConnected = false;

async function getMongoClient() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    return null;
  }
  if (mongoClient) {
    return mongoClient;
  }
  try {
    mongoClient = new MongoClient(uri);
    await mongoClient.connect();
    isConnected = true;
    console.log("Successfully connected to MongoDB");
    return mongoClient;
  } catch (error) {
    console.error("Failed to connect to MongoDB, falling back to local database", error);
    mongoClient = null;
    isConnected = false;
    return null;
  }
}

export async function dbGetUsers(): Promise<DbUser[]> {
  const client = await getMongoClient();
  if (client) {
    const db = client.db("fixmycity");
    const users = await db.collection<DbUser>("users").find({}).toArray();
    return users.map(u => ({ ...u, uid: u.uid || (u as any)._id.toString() }));
  } else {
    return getLocalDb().users;
  }
}

export async function dbGetUserByEmail(email: string): Promise<DbUser | null> {
  const client = await getMongoClient();
  if (client) {
    const db = client.db("fixmycity");
    const user = await db.collection<DbUser>("users").findOne({ email: email.toLowerCase() });
    if (user) {
      return { ...user, uid: user.uid || (user as any)._id.toString() };
    }
    return null;
  } else {
    const users = getLocalDb().users;
    return users.find((u: DbUser) => u.email.toLowerCase() === email.toLowerCase()) || null;
  }
}

export async function dbGetUserById(uid: string): Promise<DbUser | null> {
  const client = await getMongoClient();
  if (client) {
    const db = client.db("fixmycity");
    let user = await db.collection<DbUser>("users").findOne({ uid });
    if (!user) {
      try {
        user = await db.collection<DbUser>("users").findOne({ _id: new ObjectId(uid) });
      } catch (e) {}
    }
    if (user) {
      return { ...user, uid: user.uid || (user as any)._id.toString() };
    }
    return null;
  } else {
    const users = getLocalDb().users;
    return users.find((u: DbUser) => u.uid === uid) || null;
  }
}

export async function dbCreateUser(user: DbUser): Promise<DbUser> {
  const client = await getMongoClient();
  const userData = {
    ...user,
    email: user.email.toLowerCase(),
    createdAt: user.createdAt || new Date()
  };
  if (client) {
    const db = client.db("fixmycity");
    const result = await db.collection("users").insertOne(userData);
    const uid = result.insertedId.toString();
    await db.collection("users").updateOne({ _id: result.insertedId }, { $set: { uid } });
    return { ...userData, uid };
  } else {
    const dbData = getLocalDb();
    const uid = user.uid || `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newUser = { ...userData, uid };
    dbData.users.push(newUser);
    saveLocalDb(dbData);
    return newUser;
  }
}

export async function dbGetComplaints(): Promise<Complaint[]> {
  const client = await getMongoClient();
  if (client) {
    const db = client.db("fixmycity");
    const complaints = await db.collection<Complaint>("complaints").find({}).sort({ createdAt: -1 }).toArray();
    return complaints.map(c => ({ ...c, id: c.id || (c as any)._id.toString() }));
  } else {
    return getLocalDb().complaints.sort((a: Complaint, b: Complaint) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}

export async function dbCreateComplaint(complaint: Omit<Complaint, "id">): Promise<Complaint> {
  const client = await getMongoClient();
  const complaintData = {
    ...complaint,
    createdAt: complaint.createdAt || new Date()
  };
  if (client) {
    const db = client.db("fixmycity");
    const result = await db.collection("complaints").insertOne(complaintData);
    const id = result.insertedId.toString();
    await db.collection("complaints").updateOne({ _id: result.insertedId }, { $set: { id } });
    return { ...complaintData, id };
  } else {
    const dbData = getLocalDb();
    const id = `complaint_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newComplaint = { ...complaintData, id };
    dbData.complaints.push(newComplaint);
    saveLocalDb(dbData);
    return newComplaint;
  }
}

export async function dbUpdateComplaint(id: string, updates: Partial<Complaint>): Promise<Complaint | null> {
  const client = await getMongoClient();
  if (client) {
    const db = client.db("fixmycity");
    
    // Convert status / priority if they are in updates
    const updatedFields: any = { ...updates };
    
    const result = await db.collection("complaints").findOneAndUpdate(
      { id },
      { $set: updatedFields },
      { returnDocument: "after" }
    );
    
    let updatedDoc = result;
    if (!updatedDoc) {
      try {
        const result2 = await db.collection("complaints").findOneAndUpdate(
          { _id: new ObjectId(id) },
          { $set: updatedFields },
          { returnDocument: "after" }
        );
        updatedDoc = result2;
      } catch (e) {}
    }
    
    if (updatedDoc) {
      return { ...updatedDoc, id: (updatedDoc as any).id || (updatedDoc as any)._id.toString() } as unknown as Complaint;
    }
    return null;
  } else {
    const dbData = getLocalDb();
    const idx = dbData.complaints.findIndex((c: Complaint) => c.id === id);
    if (idx !== -1) {
      dbData.complaints[idx] = { ...dbData.complaints[idx], ...updates };
      saveLocalDb(dbData);
      return dbData.complaints[idx];
    }
    return null;
  }
}
