export type AmsaConfig = {
    publicKey: string;
    retry?: ScriptDownloadRetryStrategy;
}

export type AmsaConnectParams = {
    publicKey: string;
    params: OpenCallParams;
    events?: CallEvents;
}

export type OpenCallParams = {
    queueId: number;
    callerEmail?: string;
    callerName?: string;
    callerMetadata?: Record<string, any>;
}

export type CallEvents = {
    onStart?: (payload: CallStartedEvent) => void;
    onEnd?: (payload: CallEndedEvent) => void;
    onClose?: (payload: CallCloseEvent) => void;
    onError?: (payload: CallErrorEvent) => void;
}

export interface CallStartedEvent {
    callId: number;
    callerId: number;
    queueId: number;
}

export interface CallEndedEvent {
    callId: number;
    callerId: number;
    agentId: number;
    queueId: number;
    durationSeconds: number;
    endedBy: 'CALLER' | 'AGENT' | 'CONNECTION_LOST';
}

export interface CallErrorEvent {
    callId?: number;
    callerId?: number;
    agentId?: number;
    queueId?: number;
    code: 'INVALID_KEY' | 'ORIGIN_NOT_ALLOWED' | 'UNAVAILABLE' | 'CONNECTION_FAILED' | 'NETWORK' | 'PERMISSION_NOT_GRANTED' | 'UNKNOWN';
    message: string;
}

export interface CallCloseEvent {
    callId?: number;
    callerId?: number;
    agentId?: number;
    queueId?: number;
    status: 'COMPLETED' | 'ABANDONED' | 'FAILED' | 'DISMISSED' | 'UNAVAILABLE';
}

export type AvailabilityResult = {
    isAvailable: boolean;
    waitTimeInMinutes: number;
}

export type AmsaContextValue = {
    isOpen: boolean;
    openCall: (params: OpenCallParams, events?: CallEvents) => Promise<void>;
    closeCall: () => void;
    getAvailability: () => Promise<AvailabilityResult>;
}

export interface ScriptDownloadRetryStrategy {
    maxAttempt?: number;
    interval?: number;
}