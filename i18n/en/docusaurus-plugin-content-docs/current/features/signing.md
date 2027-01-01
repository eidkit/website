---
id: signing
title: Document Signing
sidebar_position: 2
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Document Signing

EidKit uses the nonRepudiation key on the Romanian CEI chip to produce a **qualified ECDSA-SHA384 signature** over a document hash. This enables PAdES/eIDAS-compatible PDF signing.

## How it works

1. Your app computes a SHA-384 hash of the document byte range to be signed
2. The user taps the card and enters their 6-digit **signing PIN**
3. The chip signs the hash using the nonRepudiation key (key ref `0x8E` in the GenPKI applet)
4. EidKit returns the raw 96-byte `r||s` ECDSA signature and the DER X.509 certificate

## Sign a document

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

```kotlin
// 1. Compute the SHA-384 hash of your document content
val hash = MessageDigest.getInstance("SHA-384").digest(documentBytes)
// hash.size == 48

// 2. Execute the signing session
val result = EidKit.signer(can = userEnteredCan)
    .sign(hash, signingPin = userEnteredSigningPin)
    .execute(isoDep)

// result.signature    — 96-byte raw ECDSA-SHA384 r||s
// result.certificate  — DER-encoded X.509 CE8E certificate
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
import CryptoKit

// 1. Compute the SHA-384 hash of your document content
let hash = Data(SHA384.hash(data: documentBytes))
// hash.count == 48

// 2. Execute the signing session
let result = try await EidKitSdk.signer(can: userEnteredCan)
    .sign(hash: hash, signingPin: userEnteredSigningPin)
    .execute()

// result.signature    — 96-byte raw ECDSA-SHA384 r||s
// result.certificate  — DER-encoded X.509 CE8E certificate
```

</TabItem>
</Tabs>

:::note Demo mode
In demo mode, signing is **simulated**: the signature and certificate are test values, do not come from the card and have no legal value, and `result.demoMode` is `true`. On Android, the card is not used at all. On iOS, the card session still runs, so a wrong PIN uses up an attempt.
:::

## Embedding the signature in a PDF

`SignResult.signature` is a raw `r||s` value. To embed it in a PDF (PAdES/eIDAS), it must be wrapped in a CMS/PKCS#7 `SignedData` structure together with the certificate.

The SDK does not do this step. Use Apache PDFBox (Android) or PDFKit/BouncyCastle to build the CMS structure yourself from `result.signature` and `result.certificate`.

## Progress events

Each event fires **before** its step begins.

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

```kotlin
EidKit.signer(can = userEnteredCan)
    .sign(hash, signingPin = userEnteredSigningPin)
    .executeFlow(isoDep)
    .collect { event ->
        when (event) {
            is SignEvent.ConnectingToCard -> showStep("Connecting to card…")
            is SignEvent.EstablishingPace -> showStep("Opening secure channel…")
            is SignEvent.VerifyingPin     -> showStep("Verifying PIN…")
            is SignEvent.SigningDocument  -> showStep("Signing document…")
            is SignEvent.Done             -> showResult(event.result)
        }
    }
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
let result = try await EidKitSdk.signer(can: userEnteredCan)
    .sign(hash: hash, signingPin: userEnteredSigningPin)
    .execute { event in
        switch event {
        case .connectingToCard: showStep("Connecting to card…")
        case .establishingPace: showStep("Opening secure channel…")
        case .verifyingPin:     showStep("Verifying PIN…")
        case .signingDocument:  showStep("Signing document…")
        @unknown default: break
        }
    }
```

</TabItem>
</Tabs>

:::warning Signing PIN
The signing PIN is **6 digits** — different from the 4-digit authentication PIN used for KYC. The Romanian CEI allows only **3 incorrect signing PIN attempts** before the signing key is permanently blocked.
:::
