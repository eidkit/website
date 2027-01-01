---
id: quickstart
title: Quickstart
sidebar_position: 2
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import CodeBlock from '@theme/CodeBlock';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

export const AndroidInstall = () => {
  const {siteConfig} = useDocusaurusContext();
  const v = siteConfig.customFields.androidVersion;
  return <CodeBlock language="kotlin">{`// app/build.gradle.kts\ndependencies {\n    implementation("ro.eidkit:sdk-android:${v}")\n}`}</CodeBlock>;
};

export const IosInstall = () => {
  const {siteConfig} = useDocusaurusContext();
  const v = siteConfig.customFields.iosVersion;
  return <CodeBlock language="swift">{`// Package.swift\ndependencies: [\n    .package(url: "https://github.com/eidkit/eidkit-ios-releases", from: "${v}"),\n],\ntargets: [\n    .target(name: "MyApp", dependencies: [\n        .product(name: "EidKit", package: "eidkit-ios-releases"),\n    ]),\n]`}</CodeBlock>;
};

# Quickstart

Get EidKit running in a mobile app in minutes.

## Requirements

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

- Android API 26+ (Android 8.0)
- A device with NFC
- A Romanian CEI card for testing

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

- iOS 15+
- iPhone 7 or later (NFC required)
- A Romanian CEI card for testing

</TabItem>
</Tabs>

## 1. Install

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

<AndroidInstall />

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

<IosInstall />

</TabItem>
</Tabs>

## 2. NFC setup

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

Add the NFC permission, intent filter, and tech filter to `AndroidManifest.xml`:

```xml
<!-- AndroidManifest.xml -->
<uses-permission android:name="android.permission.NFC" />

<application ...>
    <activity
        android:name=".MainActivity"
        android:launchMode="singleTop">  <!-- required for onNewIntent -->

        <intent-filter>
            <action android:name="android.nfc.action.TECH_DISCOVERED" />
        </intent-filter>
        <meta-data
            android:name="android.nfc.action.TECH_DISCOVERED"
            android:resource="@xml/nfc_tech_filter" />
    </activity>
</application>
```

Create `res/xml/nfc_tech_filter.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <tech-list>
        <tech>android.nfc.tech.IsoDep</tech>
    </tech-list>
</resources>
```

Attach `NfcManager` to your Activity to receive card tap events:

```kotlin
class MainActivity : ComponentActivity() {
    private val nfcManager = EidKit.nfcManager()

    override fun onResume() {
        super.onResume()
        try {
            nfcManager.enableForegroundDispatch(this)
        } catch (e: CeiError.NfcUnsupported) {
            // NFC is missing or turned off — ask the user to enable it in Settings
        }
    }

    override fun onPause() {
        super.onPause()
        nfcManager.disableForegroundDispatch(this)
    }
}
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

Add the **Near Field Communication Tag Reading** capability in Xcode (Target → Signing & Capabilities) and make sure both **TAG** and **PACE** formats are enabled.

Add to `YourApp.entitlements`:

```xml
<key>com.apple.developer.nfc.readersession.formats</key>
<array>
    <string>TAG</string>
    <string>PACE</string>
</array>
```

Add to `Info.plist` the usage description and the CEI AID identifiers:

```xml
<key>NFCReaderUsageDescription</key>
<string>EidKit reads your identity card via NFC.</string>

<key>com.apple.developer.nfc.readersession.iso7816.select-identifiers</key>
<array>
    <string>A0000002471001</string>
    <string>A000000077030C60000000FE00000500</string>
    <string>A000000077030C60000000FE0000050000</string>
    <string>E828BD080FA0000001674544415441</string>
    <string>E828BD080FD25047656E65726963</string>
</array>
```

Keep `A0000002471001` first — the SDK relies on iOS selecting this AID before the others.

The SDK presents the system NFC sheet automatically at each session — no additional UI setup needed.

</TabItem>
</Tabs>

## 3. Configure the SDK

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

Create an `Application` class and register it in the manifest:

```kotlin
class MyApp : Application() {
    override fun onCreate() {
        super.onCreate()
        EidKit.configure(this, EidKitConfig {})
    }
}
```

```xml
<!-- AndroidManifest.xml -->
<application android:name=".MyApp" ...>
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

Call `EidKitSdk.configure()` once at app startup:

```swift
@main
struct MyApp: App {
    init() {
        try? EidKitSdk.configure()
    }
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}
```

</TabItem>
</Tabs>

:::note Demo mode
The SDK runs in **demo mode** by default, ideal for development and testing without exposing real personal data. In demo mode:

- **personal text data is masked** (sex and nationality stay visible)
- **the face photo and signature image are placeholders**, even if you did not request them
- **`result.claim` is always `null`** (`nil` on iOS)
- **signing is simulated** — the signature and certificate do not come from the card

`result.demoMode` is `true` when a result comes from demo mode.

Production use requires a commercial licence, contact [hello@eidkit.ro](mailto:hello@eidkit.ro).
:::

## 4. Read a card

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

`onNewIntent` is called when an NFC card is detected. Requires `android:launchMode="singleTop"` on the Activity (configured in step 2).

```kotlin
override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    val isoDep = nfcManager.handleIntent(intent) ?: return

    lifecycleScope.launch {
        val result = EidKit.reader(can = userEnteredCan)
            .withPersonalData(pin = userEnteredPin)
            .withActiveAuth()
            .read(isoDep)

        // result.passiveAuth  — always present
        // result.identity     — name, CNP, DOB
        // result.personalData — address, document info
        // result.claim        — proof material for backend verification (null in demo mode)
    }
}
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
import EidKit

func readCard() async throws {
    let result = try await EidKitSdk.reader(can: userEnteredCan)
        .withPersonalData(pin: userEnteredPin)
        .withActiveAuth()
        .read()

    // result.passiveAuth  — always present
    // result.identity     — name, CNP, DOB
    // result.personalData — address, document info
    // result.claim        — proof material for backend verification (nil in demo mode)
}
```

</TabItem>
</Tabs>

:::info CAN
The CAN is the 6-digit number printed on the **front** of the card. The user must enter it in your app UI — never hardcode or store it.

![Location of the CAN code on the Electronic Identity Card](/img/cei-can-sample.png)
:::

:::warning PIN attempts
The Romanian CEI allows only **3 incorrect PIN attempts** before the PIN is blocked. A blocked PIN requires an in-person visit to an MAI service point to unblock. Always let the user enter their PIN themselves.
:::

## Next steps

- [KYC](/docs/features/kyc) — read identity data and photos
- [Document Signing](/docs/features/signing) — sign PDFs with the card
- [Active Authentication](/docs/features/active-auth) — verify chip authenticity
- [Chip Authentication](/docs/features/chip-auth) — bind identity to the physical chip (required for production)
- [Android API Reference ↗](https://eidkit.ro/android-api/latest/index.html)
- [iOS API Reference ↗](https://eidkit.ro/ios-api/latest/index.html)
