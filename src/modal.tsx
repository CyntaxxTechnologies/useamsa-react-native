import React, { useRef, useState, useEffect } from 'react';
import {
    Modal,
    StyleSheet,
    View,
    TouchableOpacity,
    Text,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebViewModule, { type WebViewProps, type WebViewMessageEvent } from 'react-native-webview';
import type { AmsaConnectParams, CallCloseEvent, CallEndedEvent, CallErrorEvent, CallEvents, CallStartedEvent } from './types';

const VERSION = '1.0.0';
// const CONNECT_URL = 'https://call.useamsa.com';
const CONNECT_URL = 'http://localhost:3002';
const SOURCE_CONNECTION = 'amsa-connect';
const SOURCE_SDK = '@useamsa/react'; // Or keep '@useamsa/react' if backend strictly checks that string
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

export interface AmsaConnectConfig {
    visible: boolean;
    onHide: () => void;
    publicKey: string;
    params?: AmsaConnectParams | null;
    events?: CallEvents | null;
}

const WebView = WebViewModule as unknown as React.ComponentType<WebViewProps & React.RefAttributes<any>>;

export const AmsaConnectModal: React.FC<AmsaConnectConfig> = ({ visible, onHide, publicKey, params, events }) => {
    const webViewRef = useRef<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    const onStart = (payload: CallStartedEvent) => {
        if (events?.onStart) events.onStart(payload);
    }

    const onEnd = (payload: CallEndedEvent) => {
        if (events?.onEnd) events.onEnd(payload);
    }

    const onClose = (payload: CallCloseEvent) => {
        if (events?.onClose) events.onClose(payload);
        onHide();
    }

    const onError = (payload: CallErrorEvent) => {
        if (events?.onError) events.onError(payload);
        onHide();
    }

    // Validate publicKey when modal opens (mirrors your fail() logic)
    useEffect(() => {
        if (visible && !publicKey) onError({ code: 'INVALID_KEY', message: '[amsa] A valid publicKey is required.' });
    }, [visible, publicKey]);

    if (!visible || !publicKey) return null;

    // 1. Bridge script injected BEFORE call.useamsa.com loads:
    // Routes window.parent.postMessage() from the webpage to React Native's onMessage handler
    const bridgeBeforeLoad = `
    (function() {
        var origPostMessage = window.parent.postMessage.bind(window.parent);
        window.parent.postMessage = function(data, targetOrigin) {
            if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify(data));
            }
            origPostMessage(data, '*');
        };
    })();
    true;
    `;

    const resolveConnection = (baseUrl: string) => {
        try {
            var url = new URL(baseUrl);
            var local = LOCAL_HOSTS.indexOf(url.hostname) !== -1;

            var secure = url.protocol === "https:" || (local && url.protocol === "http:");
            if (!secure) return null;

            // url.searchParams.set("key", publicKey);
            return { src: url.toString(), origin: url.origin };
        } catch (error) {
            return null;
        }
    }

    // 2. Send the "init" payload as an actual JS object (not a JSON string)
    // so call.useamsa.com receives the exact same event.data structure it expects from an iframe
    const sendInitToWebView = () => {
        const initPayload = {
            source: SOURCE_SDK, type: 'init', payload: {
                publicKey, params, sdkVersion: VERSION,
            }
        };
        const connection = resolveConnection(CONNECT_URL);

        const script = `
            window.dispatchEvent(new MessageEvent('message', {
                data: ${JSON.stringify(initPayload)},
                origin: '${connection?.origin}',
                source: window.parent
            }));
            true;
        `;

        webViewRef.current?.injectJavaScript(script);
    };

    // 3. Handle messages coming FROM call.useamsa.com
    const handleMessage = (event: WebViewMessageEvent) => {
        console.log("Received: ", event)
        if (!event.nativeEvent.url.startsWith(CONNECT_URL)) return;

        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (typeof data !== 'object' || data === null || data.source !== SOURCE_CONNECTION) return;

            switch (data.type) {
                case 'ready':
                    sendInitToWebView();
                    break;

                case 'call:start':
                    if (onStart) onStart(typeof data.payload === 'object' && data.payload !== null ? data.payload : {});
                    break;

                case 'call:end':
                    if (onEnd) onEnd(typeof data.payload === 'object' && data.payload !== null ? data.payload : {});
                    break;

                case 'call:error':
                    if (onError) onError(typeof data.payload === 'object' && data.payload !== null ? data.payload : {});
                    break;

                case 'call:close':
                    if (onClose) onClose(typeof data.payload === 'object' && data.payload !== null ? data.payload : {});
                    break;
            }
        } catch {
            // Ignore non-JSON messages
        }
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={() => onClose({ status: "DISMISSED" })} // Handles Android hardware back button (replaces Escape key)
        >
            {
                visible && (
                    <SafeAreaView style={styles.overlay}>
                        <WebView
                            ref={webViewRef}
                            source={{ uri: CONNECT_URL }}
                            style={[styles.webview, { opacity: isLoading ? 0 : 1 }]}
                            injectedJavaScriptBeforeContentLoaded={bridgeBeforeLoad}
                            //   injectedJavaScriptBeforeContentLoaded={debuggingScript}
                            onMessage={handleMessage}
                            onLoadEnd={() => setIsLoading(false)}
                            // Required for browser audio / WebRTC calls on iOS & Android:
                            javaScriptEnabled={true}
                            domStorageEnabled={true}
                            allowsInlineMediaPlayback={true}
                            mediaPlaybackRequiresUserAction={false}
                            mediaCapturePermissionGrantType="grant" // Auto-grants mic permission on iOS 15+
                            originWhitelist={['*']}
                            cacheEnabled={false}
                        />

                        {/* Loader overlay (replaces your spinner + cancel button while loading) */}
                        {isLoading && (
                            <View style={styles.loaderOverlay}>
                                <ActivityIndicator size="large" color="#ffffff" />
                                <TouchableOpacity
                                    onPress={() => onClose({ status: "DISMISSED" })}
                                    style={styles.cancelButton}
                                    accessibilityLabel="Close Connection"
                                >
                                    <Text style={styles.cancelText}>×</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </SafeAreaView>
                )
            }
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        width: "100%",
        height: "100%",
        backgroundColor: 'rgba(17, 24, 39, 0.6)',
    },
    webview: {
        flex: 1,
        backgroundColor: 'white',
    },
    loaderOverlay: {
        ...StyleSheet.absoluteFill,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelButton: {
        position: 'absolute',
        top: 70,
        right: 30,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.16)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelText: {
        color: '#ffffff',
        fontSize: 22,
        lineHeight: 24,
    },
});