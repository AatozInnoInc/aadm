import type { SharedMappingLibrary } from './SharedMappingLibrary';

/**
 * Repository interface for SharedMappingLibrary persistence.
 *
 * The domain layer defines this interface; the infrastructure layer provides
 * the chrome.storage.local implementation. No domain code may call
 * chrome.storage directly: all access goes through this contract.
 */
export interface ISharedMappingLibraryRepository {
  /** Loads the current library from storage. Returns an empty library if none exists. */
  load(): Promise<SharedMappingLibrary>;

  /** Persists the library to storage, replacing any previously stored version. */
  save(library: SharedMappingLibrary): Promise<void>;
}
