import { useState, type ReactNode } from 'react';
import type { AmsaConnectParams, AvailabilityResult, CallEvents, OpenCallParams } from './types';
import { AmsaConnectModal } from './modal';
import { AmsaContext } from './use';
import { Platform, PermissionsAndroid } from 'react-native';

export const AmsaProvider = ({ children, publicKey }: { children: ReactNode, publicKey: string }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [params, setParams] = useState<AmsaConnectParams | null>();
    const [events, setEvents] = useState<CallEvents | null>();

    async function openCall(data: OpenCallParams, events?: CallEvents): Promise<void> {
        if (isOpen) return;

        if (Platform.OS === 'android') {
            const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
            if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
                if (events?.onError) events?.onError({ code: "PERMISSION_NOT_GRANTED", message: "Microphone permission is required." });
                console.log("[amsa] Permission not granted. Microphone permission is required.")
                return;
            }
        }

        const paramData: AmsaConnectParams = { publicKey, params: data, events }

        setParams(paramData);
        setEvents(events);
        setIsOpen(true);
    }

    function closeCall() {
        setIsOpen(false);
    }

    async function getAvailability(): Promise<AvailabilityResult> {
        const response = await fetch("https://cloud.useamsa.com/api/v1/business/availability", {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${publicKey}`, 'Accept': 'application/json' }
        });
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

        const result = await response.json();

        return { isAvailable: result.data.isOpen, waitTimeInMinutes: result.data.waitTimeInMinutes };
    }

    return (
        <AmsaContext.Provider value={{ isOpen, openCall, closeCall, getAvailability }}>
            {children}

            <AmsaConnectModal
                visible={isOpen}
                onHide={closeCall}
                publicKey={publicKey}
                params={params ?? null}
                events={events}
            />
        </AmsaContext.Provider>
    );
};