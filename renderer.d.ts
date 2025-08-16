import type { UpdateStatus } from './types';

export {};

interface IUpdateApi {
    onUpdateStatus: (callback: (status: UpdateStatus) => void) => () => void;
    checkForUpdates: () => void;
    restartApp: () => void;
}

declare global {
    interface Window {
        updateApi?: IUpdateApi;
    }
}
