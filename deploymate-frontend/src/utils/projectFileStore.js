// ==========================================
// DEPLOYMATE - PROJECT FILE STORE
// Persistent Folder Access + File Cache
// Optimized Directory Scanning
// ==========================================

// ==========================================
// DATABASE CONFIGURATION
// ==========================================

const DB_NAME = "DeployMate_ProjectStorage";
const DB_VERSION = 1;
const STORE_NAME = "projectFolders";

// ==========================================
// IGNORED DIRECTORIES
// ==========================================

const IGNORED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "coverage",
  "target",
  "vendor",
  ".next",
  ".nuxt",
  ".vite",
  ".cache",
  ".turbo",
  ".vercel",
  ".output",
  "test-results",
  "__pycache__",
  ".idea",
  ".vscode",
]);

// ==========================================
// IN-MEMORY PROJECT FILE CACHE
// ==========================================

export const selectedProjectFilesByIdRef = {
  current: {},
};

// ==========================================
// OPEN INDEXEDDB
// ==========================================

const openProjectDatabase = () => {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = window.indexedDB.open(
      DB_NAME,
      DB_VERSION
    );

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "projectId",
        });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(
        request.error ||
          new Error("Unable to open project storage.")
      );
    };
  });
};

// ==========================================
// SAVE PROJECT DIRECTORY HANDLE
// ==========================================

export const saveProjectDirectoryHandle = async (
  projectId,
  directoryHandle
) => {
  if (!projectId || !directoryHandle) {
    throw new Error("Project ID or directory handle is missing.");
  }

  const database = await openProjectDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      STORE_NAME,
      "readwrite"
    );

    const store = transaction.objectStore(STORE_NAME);

    store.put({
      projectId: String(projectId),
      directoryHandle,
      folderName: directoryHandle.name,
      savedAt: new Date().toISOString(),
    });

    transaction.oncomplete = () => {
      database.close();
      resolve(true);
    };

    transaction.onerror = () => {
      database.close();
      reject(
        transaction.error ||
          new Error("Unable to save project folder.")
      );
    };
  });
};

// ==========================================
// GET SAVED PROJECT DIRECTORY HANDLE
// ==========================================

export const getProjectDirectoryHandle = async (projectId) => {
  if (!projectId) return null;

  const database = await openProjectDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      STORE_NAME,
      "readonly"
    );

    const store = transaction.objectStore(STORE_NAME);

    const request = store.get(String(projectId));

    request.onsuccess = () => {
      database.close();

      resolve(request.result || null);
    };

    request.onerror = () => {
      database.close();

      reject(
        request.error ||
          new Error("Unable to retrieve saved project folder.")
      );
    };
  });
};

// ==========================================
// REMOVE PROJECT DIRECTORY HANDLE
// ==========================================

export const removeProjectDirectoryHandle = async (projectId) => {
  if (!projectId) return;

  const database = await openProjectDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      STORE_NAME,
      "readwrite"
    );

    const store = transaction.objectStore(STORE_NAME);

    store.delete(String(projectId));

    transaction.oncomplete = () => {
      database.close();

      clearProjectFileCache(projectId);

      resolve(true);
    };

    transaction.onerror = () => {
      database.close();

      reject(
        transaction.error ||
          new Error("Unable to remove saved project folder.")
      );
    };
  });
};

// ==========================================
// CHECK DIRECTORY PERMISSION
// ==========================================

export const checkDirectoryPermission = async (
  directoryHandle,
  requestPermission = false
) => {
  if (!directoryHandle) {
    return false;
  }

  try {
    const options = {
      mode: "read",
    };

    let permission = await directoryHandle.queryPermission(options);

    if (permission === "granted") {
      return true;
    }

    if (requestPermission) {
      permission = await directoryHandle.requestPermission(options);

      return permission === "granted";
    }

    return false;
  } catch (error) {
    console.error("Directory permission check failed:", error);

    return false;
  }
};

// ==========================================
// CHECK IGNORED DIRECTORY
// ==========================================

const isIgnoredDirectory = (directoryName) => {
  return IGNORED_DIRECTORIES.has(
    String(directoryName || "").toLowerCase()
  );
};

// ==========================================
// READ DIRECTORY FILES RECURSIVELY
// Optimized: Ignored folders are skipped
// ==========================================

export const readDirectoryFiles = async (
  directoryHandle,
  parentPath = ""
) => {
  const collectedFiles = [];

  if (!directoryHandle) {
    return collectedFiles;
  }

  try {
    for await (const [entryName, entryHandle] of directoryHandle.entries()) {

      // ------------------------------------------
      // SKIP UNNECESSARY DIRECTORIES
      // ------------------------------------------

      if (
        entryHandle.kind === "directory" &&
        isIgnoredDirectory(entryName)
      ) {
        continue;
      }

      // ------------------------------------------
      // BUILD RELATIVE FILE PATH
      // ------------------------------------------

      const relativePath = parentPath
        ? `${parentPath}/${entryName}`
        : entryName;

      // ------------------------------------------
      // READ NESTED DIRECTORIES
      // ------------------------------------------

      if (entryHandle.kind === "directory") {
        const nestedFiles = await readDirectoryFiles(
          entryHandle,
          relativePath
        );

        collectedFiles.push(...nestedFiles);

        continue;
      }

      // ------------------------------------------
      // READ FILE CONTENT
      // ------------------------------------------

      if (entryHandle.kind === "file") {
        try {
          const file = await entryHandle.getFile();

          // Preserve the original nested folder path.
          file.relativePath = relativePath;

          collectedFiles.push(file);
        } catch (fileError) {
          console.warn(
            `Unable to read file: ${relativePath}`,
            fileError
          );
        }
      }
    }
  } catch (error) {
    console.error(
      `Unable to read directory: ${parentPath || directoryHandle.name}`,
      error
    );

    throw error;
  }

  return collectedFiles;
};

// ==========================================
// GET FILES FROM DIRECTORY HANDLE
// ==========================================

export const getFilesFromDirectoryHandle = async (
  directoryHandle,
  requestPermission = false
) => {
  if (!directoryHandle) {
    throw new Error("Project folder handle is missing.");
  }

  const hasPermission = await checkDirectoryPermission(
    directoryHandle,
    requestPermission
  );

  if (!hasPermission) {
    throw new Error(
      "Project folder permission is not available. Please reconnect the folder."
    );
  }

  const files = await readDirectoryFiles(directoryHandle);

  if (files.length === 0) {
    throw new Error(
      "No project files were found in the selected folder."
    );
  }

  return files;
};

// ==========================================
// GET PROJECT FILES
// Uses cache first, otherwise reads saved folder
// ==========================================

export const getProjectFiles = async (
  projectId,
  requestPermission = false
) => {
  if (!projectId) {
    throw new Error("Project ID is required.");
  }

  const normalizedId = String(projectId);

  // ------------------------------------------
  // RETURN CACHED FILES IF AVAILABLE
  // ------------------------------------------

  const cachedFiles =
    selectedProjectFilesByIdRef.current[normalizedId];

  if (cachedFiles && cachedFiles.length > 0) {
    return cachedFiles;
  }

  // ------------------------------------------
  // GET SAVED DIRECTORY HANDLE
  // ------------------------------------------

  const savedFolder = await getProjectDirectoryHandle(
    normalizedId
  );

  if (!savedFolder || !savedFolder.directoryHandle) {
    throw new Error(
      "Saved project folder was not found. Please reconnect the project folder."
    );
  }

  // ------------------------------------------
  // READ LATEST PROJECT FILES
  // ------------------------------------------

  const files = await getFilesFromDirectoryHandle(
    savedFolder.directoryHandle,
    requestPermission
  );

  // ------------------------------------------
  // CACHE PROJECT FILES
  // ------------------------------------------

  selectedProjectFilesByIdRef.current[normalizedId] = files;

  return files;
};

// ==========================================
// SELECT PROJECT DIRECTORY
// ==========================================

export const selectProjectDirectory = async () => {
  if (!window.showDirectoryPicker) {
    throw new Error(
      "Folder selection is not supported in this browser. Please use Chrome or Edge."
    );
  }

  try {
    const directoryHandle = await window.showDirectoryPicker({
      mode: "read",
    });

    return directoryHandle;
  } catch (error) {
    if (error.name === "AbortError") {
      return null;
    }

    throw error;
  }
};

// ==========================================
// CACHE PROJECT FILES
// ==========================================

export const cacheProjectFiles = (projectId, files) => {
  if (!projectId || !Array.isArray(files)) {
    return;
  }

  selectedProjectFilesByIdRef.current[String(projectId)] = files;
};

// ==========================================
// CLEAR PROJECT FILE CACHE
// ==========================================

export const clearProjectFileCache = (projectId) => {
  if (!projectId) return;

  delete selectedProjectFilesByIdRef.current[
    String(projectId)
  ];
};

// ==========================================
// CLEAR ALL PROJECT FILE CACHE
// ==========================================

export const clearAllProjectFileCache = () => {
  selectedProjectFilesByIdRef.current = {};
};

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default getProjectFiles;