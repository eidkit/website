---
id: signing
title: Semnare documente
sidebar_position: 2
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Semnare documente

EidKit folosește cheia de non-repudiere de pe cipul CEI românesc pentru a produce o **semnătură calificată ECDSA-SHA384** peste un hash de document. Aceasta permite semnarea PDF conform PAdES/eIDAS.

## Cum funcționează

1. Aplicația ta calculează un hash SHA-384 al intervalului de octeți din document care urmează să fie semnat
2. Utilizatorul apropie cardul și introduce **PIN-ul de semnătură** de 6 cifre
3. Cipul semnează hash-ul folosind cheia de non-repudiere (referință cheie `0x8E` în applet-ul GenPKI)
4. EidKit returnează semnătura ECDSA brută de 96 de octeți `r||s` și certificatul X.509 DER

## Semnează un document

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

```kotlin
// 1. Calculează hash-ul SHA-384 al conținutului documentului
val hash = MessageDigest.getInstance("SHA-384").digest(bytesDocument)
// hash.size == 48

// 2. Execută sesiunea de semnare
val result = EidKit.signer(can = canIntrodusDeutilizator)
    .sign(hash, signingPin = pinSemnareIntrodusDeutilizator)
    .execute(isoDep)

// result.signature    — semnătură ECDSA-SHA384 brută r||s, 96 octeți
// result.certificate  — certificat X.509 DER (CE8E)
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
import CryptoKit

// 1. Calculează hash-ul SHA-384 al conținutului documentului
let hash = Data(SHA384.hash(data: bytesDocument))
// hash.count == 48

// 2. Execută sesiunea de semnare
let result = try await EidKitSdk.signer(can: canIntrodusDeutilizator)
    .sign(hash: hash, signingPin: pinSemnareIntrodusDeutilizator)
    .execute()

// result.signature    — semnătură ECDSA-SHA384 brută r||s, 96 octeți
// result.certificate  — certificat X.509 DER (CE8E)
```

</TabItem>
</Tabs>

:::note Mod demo
În modul demo, semnarea este **simulată**: semnătura și certificatul sunt de test, nu provin de pe card și nu au valoare juridică, iar `result.demoMode` este `true`. Pe Android, cardul nu este folosit deloc. Pe iOS, sesiunea cu cardul rulează, deci un PIN greșit consumă o încercare.
:::

## Integrarea semnăturii în PDF

`SignResult.signature` este o valoare `r||s` brută. Pentru a o integra într-un PDF (PAdES/eIDAS), trebuie împachetată într-o structură CMS/PKCS#7 `SignedData` împreună cu certificatul.

SDK-ul nu face acest pas. Folosește Apache PDFBox (Android) sau PDFKit/BouncyCastle pentru a construi structura CMS din `result.signature` și `result.certificate`.

## Evenimente de progres

Fiecare eveniment este emis **înainte** de începerea pasului.

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

```kotlin
EidKit.signer(can = canIntrodusDeutilizator)
    .sign(hash, signingPin = pinSemnareIntrodusDeutilizator)
    .executeFlow(isoDep)
    .collect { event ->
        when (event) {
            is SignEvent.ConnectingToCard -> afiseazaPas("Se conectează la card…")
            is SignEvent.EstablishingPace -> afiseazaPas("Se deschide canalul securizat…")
            is SignEvent.VerifyingPin     -> afiseazaPas("Se verifică PIN-ul…")
            is SignEvent.SigningDocument  -> afiseazaPas("Se semnează documentul…")
            is SignEvent.Done             -> afiseazaRezultat(event.result)
        }
    }
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
let result = try await EidKitSdk.signer(can: canIntrodusDeutilizator)
    .sign(hash: hash, signingPin: pinSemnareIntrodusDeutilizator)
    .execute { event in
        switch event {
        case .connectingToCard: afiseazaPas("Se conectează la card…")
        case .establishingPace: afiseazaPas("Se deschide canalul securizat…")
        case .verifyingPin:     afiseazaPas("Se verifică PIN-ul…")
        case .signingDocument:  afiseazaPas("Se semnează documentul…")
        @unknown default: break
        }
    }
```

</TabItem>
</Tabs>

:::warning PIN de semnătură
PIN-ul de semnătură are **6 cifre** — diferit de PIN-ul de autentificare de 4 cifre folosit pentru KYC. CEI românesc permite doar **3 încercări incorecte de PIN de semnătură** înainte de blocarea permanentă a cheii de semnare.
:::
