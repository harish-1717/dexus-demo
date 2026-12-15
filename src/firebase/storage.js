import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from './firebase';
import { validateImageFile } from '../utils/validators';

function uploadFileWithProgress(storagePath, file, onProgress) {
  return new Promise((resolve, reject) => {
    if (!isFirebaseConfigured || !storage) {
      reject(new Error('Firebase Storage is not configured. Check your .env Firebase settings.'));
      return;
    }

    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

function sanitizeFilename(name = 'upload.png') {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
}

export async function uploadCollegeLogo(uid, file, onProgress) {
  const err = validateImageFile(file, 'College logo');
  if (err) throw new Error(err);
  const path = `college-logos/${uid}/${Date.now()}-${sanitizeFilename(file.name)}`;
  return uploadFileWithProgress(path, file, onProgress);
}
