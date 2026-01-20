export interface KeyValue {
    key: string;
    value: string;
}

export interface RequestData {
    id: string;
    name: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    url: string;
    headers: KeyValue[];
    params: KeyValue[];
    body: string;
    auth: {
        type: 'none' | 'bearer' | 'apikey';
        token?: string;
        key?: string;
        value?: string;
    };
    disableBaseUrl?: boolean;
    visualPosition?: { x: number; y: number };
}

export interface Collection {
    id: string;
    name: string;
    baseUrl?: string;
    defaultHeaders?: KeyValue[];
    defaultAuth?: {
        type: 'none' | 'bearer' | 'apikey';
        token?: string;
        key?: string;
        value?: string;
    };
    variables?: KeyValue[];
    requests: RequestData[];
    children?: Collection[];
    isExpanded?: boolean;
    visualPosition?: { x: number; y: number };
}

export interface SystemSettings {
    fontSize: number;
    fontFamily: string;
    theme: 'dark' | 'light' | 'midnight';
    sidebarWidth: number;
    responsePanelWidth: number;
}

export interface Annotation {
    id: string;
    text: string;
    x: number;
    y: number;
    color?: string;
    fontSize?: number;
    width?: number;
    parentId?: string | null;
    linkSide?: 'top' | 'bottom' | 'left' | 'right' | null;
}

export interface AppData {
    collections: Collection[];
    history: RequestData[];
    environments: any[];
    activeEnvironmentId: string | null;
    systemSettings: SystemSettings;
    annotations: Annotation[];
}
