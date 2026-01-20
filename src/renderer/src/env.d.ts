import { AppData } from '../../../shared/types'

declare global {
    interface Window {
        api: {
            saveData: (data: AppData) => Promise<{ success: boolean; error?: string }>;
            loadData: () => Promise<AppData | null>;
        };
    }
}

declare module "*.png" {
    const value: string;
    export default value;
}

declare module "*.jpg" {
    const value: string;
    export default value;
}

declare module "*.jpeg" {
    const value: string;
    export default value;
}

declare module "*.svg" {
    const value: string;
    export default value;
}
