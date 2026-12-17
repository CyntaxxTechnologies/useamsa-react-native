# @useamsa/react-native

Add browser-based voice calls to your React Native app with [Amsa](https://useamsa.com).

This package opens a webview to the Amsa call portal (`call.useamsa.com`), where the call logic runs, and gives you a small React API to start calls, end them, check availability, and listen for call events.

## Features

- Start a call with a single function call
- Receive callbacks when a call starts, ends, closes, or fails
- Check whether your business is available and the estimated wait time
- Pass caller details (name, email, custom metadata) to your agents
- Fully typed with TypeScript

## Installation

```bash
npm install @useamsa/react-native
```

or

```bash
yarn add @useamsa/react-native
```

For iOS, install the native pods:

```bash
cd ios && pod install
```

## Platform setup

Calls need microphone access, so you must configure both platforms in **your app**.

### Android

Add these permissions to `android/app/src/main/AndroidManifest.xml`, above the `<application>` tag:

```xml
<uses-permission android:name="android.permission.INTERNET"/>
<uses-permission android:name="android.permission.RECORD_AUDIO"/>
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS"/>
```

### iOS

Add a microphone usage description to `ios/<YourApp>/Info.plist`. Without it, iOS crashes the app when the microphone is requested.

```xml
<key>NSMicrophoneUsageDescription</key>
<string>Microphone access is needed to make calls.</string>
```

Then enable the microphone permission macro in `ios/Podfile`, inside `post_install`:

```ruby
post_install do |installer|
  # ...your existing post_install setup (e.g. react_native_post_install)

  installer.pods_project.targets.each do |target|
    target.build_configurations.each do |config|
      config.build_settings['GCC_PREPROCESSOR_DEFINITIONS'] ||= [
        '$(inherited)',
        'PERMISSION_MICROPHONE=1',
      ]
    end
  end
end
```

Run `pod install` again after editing the Podfile.

**Requirements:** iOS 15+ is recommended for in-app microphone permission handling. Calls must be tested on a **real device**, because simulators and some emulators have unreliable microphone input.

## Quick start

Wrap your app (or the part of it that needs calling) in `AmsaProvider`, then use the `useAmsa` hook anywhere inside it.

```tsx
// App.tsx
import { AmsaProvider } from '@useamsa/react-native';

export default function App() {
  return (
    <AmsaProvider publicKey="YOUR_PUBLIC_KEY">
      <Home />
    </AmsaProvider>
  );
}
```

```tsx
// Home.tsx
import { Button } from 'react-native';
import { useAmsa } from '@useamsa/react-native';

export function Home() {
  const { openCall } = useAmsa();

  return (
    <Button
      title="Call support"
      onPress={() =>
        openCall(
          {
            queueId: 12,
            callerName: 'Ada Lovelace',
            callerEmail: 'ada@example.com',
          },
          {
            onStart: (e) => console.log(`Call ${e.callId} started`),
            onEnd: (e) => console.log(`Call ended after ${e.durationSeconds}s`),
            onError: (e) => console.log(`Error ${e.code}: ${e.message}`),
          },
        )
      }
    />
  );
}
```

> Your `publicKey` is safe to ship in your app. Never put a secret key in client code.

## API

### `AmsaProvider`

Initializes Amsa and makes the call context available to your component tree.

```tsx
<AmsaProvider publicKey="YOUR_PUBLIC_KEY">{children}</AmsaProvider>
```

| Prop | Type | Required | Description |
| --- | --- | --- | --- |
| `publicKey` | `string` | Yes | Your Amsa public key. |

### `useAmsa`

A hook that returns the Amsa context. It must be used inside an `AmsaProvider`.

```tsx
const { isOpen, openCall, closeCall, getAvailability } = useAmsa();
```

| Member | Type | Description |
| --- | --- | --- |
| `isOpen` | `boolean` | `true` while the call webview is open, `false` otherwise. |
| `openCall(params, events?)` | `Promise<void>` | Opens the webview and starts the call. |
| `closeCall()` | `void` | Ends the call and closes the webview. |
| `getAvailability()` | `Promise<AvailabilityResult>` | Checks whether the business is available. |

### `openCall`

```ts
openCall(params: OpenCallParams, events?: CallEvents): Promise<void>
```

| Parameter | Type | Description |
| --- | --- | --- |
| `params` | `OpenCallParams` | Who is calling and which queue to join. |
| `events` | `CallEvents` | Optional callbacks for call events. |

#### `OpenCallParams`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `queueId` | `number` | Yes | The queue the call is routed to. |
| `callerEmail` | `string` | No | The caller's email address. |
| `callerName` | `string` | No | The caller's display name. |
| `callerMetadata` | `Record<string, any>` | No | Any extra data you want attached to the caller. Must be JSON-serializable. |

### `closeCall`

Ends the active call and closes the webview.

```tsx
closeCall();
```

### `getAvailability`

Checks whether your business is currently available. Use it to decide whether to show a call button.

```tsx
const availability = await getAvailability();

if (availability.isAvailable) {
  // Show the call button
} else {
  // Show an "unavailable" message
}
```

#### `AvailabilityResult`

| Field | Type | Description |
| --- | --- | --- |
| `isAvailable` | `boolean` | Whether an agent can take the call. |
| `waitTimeInSeconds` | `number` | Estimated wait time in seconds. |

## Events

Pass a `CallEvents` object to `openCall` to react to what happens during a call. Every callback is optional.

```ts
const events: CallEvents = {
  onStart: (e: CallStartedEvent) => {},
  onEnd: (e: CallEndedEvent) => {},
  onClose: (e: CallCloseEvent) => {},
  onError: (e: CallErrorEvent) => {},
};
```

### `onStart` → `CallStartedEvent`

Fired when the call connects.

| Field | Type |
| --- | --- |
| `callId` | `number` |
| `callerId` | `number` |
| `queueId` | `number` |

### `onEnd` → `CallEndedEvent`

Fired when the call ends.

| Field | Type | Description |
| --- | --- | --- |
| `callId` | `number` | |
| `callerId` | `number` | |
| `agentId` | `number` | |
| `queueId` | `number` | |
| `durationSeconds` | `number` | Length of the call. |
| `endedBy` | `'CALLER' \| 'AGENT' \| 'CONNECTION_LOST'` | Who or what ended the call. |

### `onClose` → `CallCloseEvent`

Fired when the call webview closes, whether or not a call took place.

| Field | Type |
| --- | --- |
| `callId` | `number \| undefined` |
| `callerId` | `number \| undefined` |
| `agentId` | `number \| undefined` |
| `queueId` | `number \| undefined` |
| `status` | `'COMPLETED' \| 'ABANDONED' \| 'FAILED' \| 'DISMISSED' \| 'UNAVAILABLE'` |

`status` values:

| Value | Meaning |
| --- | --- |
| `COMPLETED` | The call finished normally. |
| `ABANDONED` | The caller left before an agent answered. |
| `FAILED` | The call failed. |
| `DISMISSED` | The caller closed the screen. |
| `UNAVAILABLE` | No agent was available. |

### `onError` → `CallErrorEvent`

Fired when something goes wrong.

| Field | Type |
| --- | --- |
| `callId` | `number \| undefined` |
| `callerId` | `number \| undefined` |
| `agentId` | `number \| undefined` |
| `queueId` | `number \| undefined` |
| `code` | `'INVALID_KEY' \| 'ORIGIN_NOT_ALLOWED' \| 'UNAVAILABLE' \| 'CONNECTION_FAILED' \| 'NETWORK' \| 'PERMISSION_NOT_GRANTED' \| 'UNKNOWN'` |
| `message` | `string` |

`code` values:

| Value | Meaning |
| --- | --- |
| `INVALID_KEY` | The public key is invalid. |
| `ORIGIN_NOT_ALLOWED` | The app's origin isn't allowed for this key. |
| `UNAVAILABLE` | The business is unavailable. |
| `CONNECTION_FAILED` | The call could not be connected. |
| `NETWORK` | A network problem occurred. |
| `PERMISSION_NOT_GRANTED` | Microphone permission was denied. |
| `UNKNOWN` | An unexpected error occurred. |

## Example: check availability, then call

```tsx
import { Alert, Button } from 'react-native';
import { useAmsa } from '@useamsa/react-native';

export function CallButton() {
  const { openCall, getAvailability } = useAmsa();

  const handlePress = async () => {
    const availability = await getAvailability();

    if (!availability.isAvailable) {
      Alert.alert('Unavailable', 'No agents are available right now.');
      return;
    }

    await openCall(
      { queueId: 12 },
      {
        onError: (e) => {
          if (e.code === 'PERMISSION_NOT_GRANTED') {
            // Ask the user to enable the microphone in Settings
          }
        },
      },
    );
  };

  return <Button title="Call support" onPress={handlePress} />;
}
```

## TypeScript

All types are exported from the package:

```ts
import type {
  AmsaConfig,
  AmsaContextValue,
  AvailabilityResult,
  CallCloseEvent,
  CallEndedEvent,
  CallErrorEvent,
  CallEvents,
  CallStartedEvent,
  OpenCallParams,
} from '@useamsa/react-native';
```

## Troubleshooting

- **No microphone prompt, or `PERMISSION_NOT_GRANTED`:** check the Android permissions, the iOS `NSMicrophoneUsageDescription`, and the Podfile macro above. Then confirm the user hasn't denied access in system settings.
- **`useAmsa` throws or returns nothing:** make sure the component calling it is rendered inside `AmsaProvider`.
- **`INVALID_KEY`:** confirm the `publicKey` matches the one in your Amsa dashboard.
- **`ORIGIN_NOT_ALLOWED`:** the key isn't allowed for this app. Check your allowed origins in the Amsa dashboard.
- **No audio on a simulator or emulator:** test on a real device.
- **iOS changes not taking effect:** run `pod install` and rebuild the app after editing the Podfile or `Info.plist`.

## Support

- Website: [useamsa.com](https://useamsa.com)
- Issues: open an issue on the [GitHub repository](https://github.com/CyntaxxTechnologies/amsa-react-native/issues)

## License

See the [LICENSE](LICENSE) file.