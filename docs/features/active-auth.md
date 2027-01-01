---
id: active-auth
title: Autentificare activă
sidebar_position: 3
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Autentificare activă

Autentificarea activă verifică că cipul cardului este **autentic și nu a fost clonat**. Folosește un protocol challenge-response cu cheia de autentificare a cipului.

## Cum funcționează

1. EidKit generează un challenge aleatoriu și îl trimite cipului
2. Cipul semnează challenge-ul cu cheia privată de autentificare internă
3. EidKit verifică semnătura față de cheia publică din certificatul de autentificare citit de pe card (CE81)
4. Dacă este validă, `result.activeAuth` este `Verified` și `result.claim` include un `activeAuthProof`

`activeAuthProof` conține challenge-ul, semnătura cipului și certificatul X.509 — material criptografic brut pe care backend-ul tău trebuie să îl verifice independent.

:::caution Backend-ul trebuie să verifice dovada
Nu trata niciodată prezența lui `activeAuthProof` ca pe o reușită. Backend-ul trebuie să verifice singur semnătura cipului, certificatul și challenge-ul, și să respingă cererea dacă verificarea eșuează. Pentru protecție la replay, generează challenge-ul de 48 de octeți pe server și transmite-l cu `withActiveAuth(nonce)` (`withActiveAuth(nonce:)` pe iOS).
:::

:::note Format de transport
Serializarea `CeiIdentityClaim` într-un format de transport (JWT, CBOR etc.) pentru transmiterea către backend este planificată într-un milestone viitor. Deocamdată, claim-ul este un obiect în memorie disponibil în cadrul sesiunii.
:::

## Activare autentificare activă

Autentificarea activă partajează sesiunea PACE cu citirea datelor personale — `withPersonalData(pin:)` trebuie apelat și el.

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

```kotlin
val result = EidKit.reader(can = canIntrodusDeutilizator)
    .withPersonalData(pin = pinIntrodusDeutilizator)
    .withActiveAuth()           // activează autentificarea activă
    .read(isoDep)

when (result.activeAuth) {
    is ActiveAuthStatus.Verified -> {
        // Cipul este autentic
        val claim = result.claim   // include activeAuthProof; null în modul demo
        // Trimite claim-ul la backend pentru verificare
    }
    is ActiveAuthStatus.Failed  -> {
        // Cipul a eșuat autentificarea activă — posibil atac de clonare
    }
    is ActiveAuthStatus.Skipped -> {
        // withActiveAuth() nu a fost apelat
    }
}
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
let result = try await EidKitSdk.reader(can: canIntrodusDeutilizator)
    .withPersonalData(pin: pinIntrodusDeutilizator)
    .withActiveAuth()           // activează autentificarea activă
    .read()

switch result.activeAuth {
case .verified:
    // Cipul este autentic
    let claim = result.claim   // include activeAuthProof; nil în modul demo
    // Trimite claim-ul la backend pentru verificare
case .failed:
    // Cipul a eșuat autentificarea activă — posibil atac de clonare
    break
case .skipped:
    // withActiveAuth() nu a fost apelat
    break
@unknown default:
    break
}
```

</TabItem>
</Tabs>

## Claim-ul de identitate

Când autentificarea pasivă reușește și identitatea a fost citită, `result.claim` este un `CeiIdentityClaim` care conține:

| Câmp | Descriere |
|------|-----------|
| `identity` | Câmpuri de identitate de bază (nume, CNP, dată de naștere) |
| `passiveAuthProof` | SOD + certificatele DSC și CSCA — pentru verificarea semnăturii MAI |
| `activeAuthProof` | Challenge + semnătură cip + certificat — dovedește că cardul este autentic doar după ce backend-ul le verifică |
| `issuedAt` | Timestamp-ul sesiunii — milisecunde Unix (`Long`) pe Android, `Date` pe iOS |

În modul demo, `result.claim` este întotdeauna `null` (`nil` pe iOS).

Backend-ul tău trebuie să verifice `activeAuthProof`, controlând semnătura cipului față de cheia publică din certificatul inclus.

## Autentificare pasivă vs. activă

| | Autentificare pasivă | Autentificare activă |
|---|---|---|
| Ce dovedește | Datele au fost emise de MAI și nu au fost modificate | Cipul este autentic (nu o copie clonată a datelor) |
| Rulează întotdeauna | Da | Doar când `withActiveAuth()` este apelat |
| Necesită PIN | Nu | Da (partajează sesiunea cu `withPersonalData`) |
| Latență adăugată | ~0.5s | ~1s |
