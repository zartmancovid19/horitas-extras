import { User, Role, OvertimeLog, LogStatus, CompensationLog, ActivityLog, ActivityType, Geolocation } from '../types';
import { auth, db, storage } from './firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import {
  ref,
  uploadString,
  getDownloadURL,
} from 'firebase/storage';


// Helper to get user profile from Firestore
const _getUserProfile = async (firebaseUser: { uid: string; email?: string | null; displayName?: string | null; photoURL?: string | null }): Promise<User> => {
  const userDocRef = doc(db, 'users', firebaseUser.uid);
  const userDoc = await getDoc(userDocRef);

  if (userDoc.exists()) {
    return { id: userDoc.id, ...userDoc.data() } as User;
  } else {
    // Create new user profile if it doesn't exist
    const newUser: User = {
      id: firebaseUser.uid,
      email: firebaseUser.email!,
      name: firebaseUser.displayName || firebaseUser.email!,
      role: firebaseUser.email === 'opuestoami@gmail.com' ? Role.ADMIN : Role.EMPLOYEE,
      picture: firebaseUser.photoURL || undefined,
    };
    await setDoc(userDocRef, newUser);
    return newUser;
  }
};


export const api = {
  login: async (email: string, password: string): Promise<User | null> => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return await _getUserProfile(userCredential.user);
    } catch (error) {
      console.error("Firebase login error:", error);
      return null;
    }
  },

  logout: async (): Promise<void> => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Firebase logout error:", error);
    }
  },

  registerUser: async (name: string, email: string, password: string): Promise<User> => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const { user } = userCredential;
    const newUser: User = {
      id: user.uid,
      name,
      email,
      role: email === 'opuestoami@gmail.com' ? Role.ADMIN : Role.EMPLOYEE,
    };
    await setDoc(doc(db, 'users', user.uid), newUser);
    return newUser;
  },

  getAllActivities: async (): Promise<ActivityLog[]> => {
    const overtimeQuery = query(collection(db, 'overtimeLogs'), orderBy('date', 'desc'));
    const compensationQuery = query(collection(db, 'compensationLogs'), orderBy('date', 'desc'));
    
    const [overtimeSnapshot, compensationSnapshot] = await Promise.all([
        getDocs(overtimeQuery),
        getDocs(compensationQuery),
    ]);

    const overtimeActivities: ActivityLog[] = overtimeSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), type: ActivityType.OVERTIME } as ActivityLog));
    const compensationActivities: ActivityLog[] = compensationSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), type: ActivityType.COMPENSATION } as ActivityLog));

    const allActivities = [...overtimeActivities, ...compensationActivities];
    return allActivities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  addLog: async (logData: Omit<OvertimeLog, 'id' | 'status' | 'userName' | 'photoURL'> & {photoBase64?: string}): Promise<OvertimeLog> => {
    const { photoBase64, location, ...restData } = logData;
    
    const user = await _getUserProfile({ uid: logData.userId });
    
    // Explicitly build the payload to ensure data integrity before sending to Firestore.
    // This prevents subtle issues with object structures that can cause the write operation to hang.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
        userId: restData.userId,
        date: restData.date,
        startTime: restData.startTime,
        endTime: restData.endTime,
        notes: restData.notes,
        status: LogStatus.PENDING,
        userName: user.name,
    };

    if (location) {
        // Reconstruct the location object to ensure it's a clean data structure.
        payload.location = {
            latitude: location.latitude,
            longitude: location.longitude,
        };
    }

    if (photoBase64) {
        const docRef = doc(collection(db, 'overtimeLogs'));
        const storageRef = ref(storage, `overtime_photos/${logData.userId}/${docRef.id}.jpg`);
        await uploadString(storageRef, photoBase64, 'data_url');
        const photoURL = await getDownloadURL(storageRef);
        
        payload.photoURL = photoURL;
        await setDoc(docRef, payload);
        return { ...payload, id: docRef.id };
    } else {
        const docRef = await addDoc(collection(db, 'overtimeLogs'), payload);
        return { ...payload, id: docRef.id };
    }
  },

  updateLogStatus: async (logId: string, status: LogStatus): Promise<OvertimeLog> => {
    const logRef = doc(db, 'overtimeLogs', logId);
    await updateDoc(logRef, { status });
    const updatedDoc = await getDoc(logRef);
    return { id: updatedDoc.id, ...updatedDoc.data() } as OvertimeLog;
  },

  updateCompensationStatus: async (logId: string, status: LogStatus): Promise<CompensationLog> => {
    const logRef = doc(db, 'compensationLogs', logId);
    await updateDoc(logRef, { status });
    const updatedDoc = await getDoc(logRef);
    return { id: updatedDoc.id, ...updatedDoc.data() } as CompensationLog;
  },

  getEmployees: async(): Promise<User[]> => {
    const usersQuery = query(collection(db, 'users'), where('role', '==', Role.EMPLOYEE));
    const querySnapshot = await getDocs(usersQuery);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
  },

  addCompensationLog: async (compData: Omit<CompensationLog, 'id' | 'userName' | 'status'>): Promise<CompensationLog> => {
    const user = await _getUserProfile({ uid: compData.userId });
    const newCompLog: Omit<CompensationLog, 'id'> = {
      ...compData,
      userName: user.name,
      status: LogStatus.PENDING,
    };
    const docRef = await addDoc(collection(db, 'compensationLogs'), newCompLog);
    return { ...newCompLog, id: docRef.id };
  },
  
  getActivityForUser: async (userId: string): Promise<ActivityLog[]> => {
    const overtimeQuery = query(collection(db, 'overtimeLogs'), where('userId', '==', userId));
    const compensationQuery = query(collection(db, 'compensationLogs'), where('userId', '==', userId));

    const [overtimeSnapshot, compensationSnapshot] = await Promise.all([
        getDocs(overtimeQuery),
        getDocs(compensationQuery),
    ]);
    
    const userLogs: ActivityLog[] = overtimeSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), type: ActivityType.OVERTIME } as ActivityLog));
    const userCompensations: ActivityLog[] = compensationSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), type: ActivityType.COMPENSATION } as ActivityLog));
      
    const combined = [...userLogs, ...userCompensations];
    
    return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },
};
