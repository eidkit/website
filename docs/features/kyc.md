---
id: kyc
title: KYC — Citire date card
sidebar_position: 1
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# KYC — Citire date card

EidKit citește datele de identitate, fotografiile și informațiile despre adresă din cipul CEI românesc într-o singură sesiune NFC.

## Ce poți citi

| Date | Sursă | Necesită |
|------|-------|---------|
| Nume, CNP, dată de naștere, sex, naționalitate | Applet EDATA | PIN autentificare 4 cifre |
| Localitate naștere, adresă, număr document, dată expirare | Applet EDATA | PIN autentificare 4 cifre |
| Fotografie față (JPEG, ~24 KB) | DG2 | Fără PIN (~7s) |
| Imagine semnătură olografă (JPEG, ~2.6 KB) | DG7 | Fără PIN (~1.5s) |

Autentificarea pasivă rulează întotdeauna — SDK-ul verifică automat datele față de certificatul rădăcină MAI.

## Citire de bază (doar identitate)

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

```kotlin
val result = EidKit.reader(can = canIntrodusDeutilizator)
    .withPersonalData(pin = pinIntrodusDeutilizator)
    .read(isoDep)

val identity = result.identity
// identity?.firstName, identity?.lastName
// identity?.cnp          — cod numeric personal
// identity?.dateOfBirth
// identity?.sex
// identity?.nationality

val personal = result.personalData
// personal?.address      — adresă completă
// personal?.documentNumber
// personal?.expiryDate
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
let result = try await EidKitSdk.reader(can: canIntrodusDeutilizator)
    .withPersonalData(pin: pinIntrodusDeutilizator)
    .read()

let identity = result.identity
// identity?.firstName, identity?.lastName
// identity?.cnp          — cod numeric personal
// identity?.dateOfBirth
// identity?.sex
// identity?.nationality

let personal = result.personalData
// personal?.address      — adresă completă
// personal?.documentNumber
// personal?.expiryDate
```

</TabItem>
</Tabs>

## Citire cu fotografie

Includerea fotografiei față adaugă ~7 secunde la sesiune. Solicită-o doar când este necesar. În modul demo primești imagini demonstrative.

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

```kotlin
val result = EidKit.reader(can = canIntrodusDeutilizator)
    .withPersonalData(pin = pinIntrodusDeutilizator)
    .withPhoto()              // DG2 — ~7s
    .withSignatureImage()     // DG7 — ~1.5s (opțional)
    .read(isoDep)

result.photo?.let { jpegBytes ->
    val bitmap = BitmapFactory.decodeByteArray(jpegBytes, 0, jpegBytes.size)
    imageView.setImageBitmap(bitmap)
}
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
let result = try await EidKitSdk.reader(can: canIntrodusDeutilizator)
    .withPersonalData(pin: pinIntrodusDeutilizator)
    .withPhoto()              // DG2 — ~7s
    .withSignatureImage()     // DG7 — ~1.5s (opțional)
    .read()

if let jpegData = result.photo {
    let image = UIImage(data: jpegData)
    imageView.image = image
}
```

</TabItem>
</Tabs>

## Evenimente de progres

Folosește `readFlow` (Android) sau supraîncărcarea cu `onEvent` (iOS) pentru a actualiza o interfață wizard în timpul sesiunii. Fiecare eveniment este emis **înainte** de începerea pasului. `EstablishingPace` apare de două ori când citești date personale, pentru că se deschid două canale PACE.

<Tabs groupId="platform">
<TabItem value="android" label="Android (Kotlin)">

```kotlin
EidKit.reader(can = canIntrodusDeutilizator)
    .withPersonalData(pin = pinIntrodusDeutilizator)
    .readFlow(isoDep)
    .collect { event ->
        when (event) {
            is ReadEvent.ConnectingToCard      -> afiseazaPas("Se conectează la card…")
            is ReadEvent.EstablishingPace      -> afiseazaPas("Se deschide canalul securizat…")
            is ReadEvent.ReadingPhoto          -> afiseazaPas("Se citește fotografia…")
            is ReadEvent.ReadingSignatureImage -> afiseazaPas("Se citește imaginea semnăturii…")
            is ReadEvent.VerifyingPassiveAuth  -> afiseazaPas("Se verifică datele…")
            is ReadEvent.VerifyingPin          -> afiseazaPas("Se verifică PIN-ul…")
            is ReadEvent.ReadingIdentity       -> afiseazaPas("Se citește identitatea…")
            is ReadEvent.VerifyingActiveAuth   -> afiseazaPas("Se verifică cipul…")
            is ReadEvent.Done                  -> afiseazaRezultat(event.result)
        }
    }
```

</TabItem>
<TabItem value="ios" label="iOS (Swift)">

```swift
let result = try await EidKitSdk.reader(can: canIntrodusDeutilizator)
    .withPersonalData(pin: pinIntrodusDeutilizator)
    .read { event in
        switch event {
        case .connectingToCard:      afiseazaPas("Se conectează la card…")
        case .establishingPace:      afiseazaPas("Se deschide canalul securizat…")
        case .readingPhoto:          afiseazaPas("Se citește fotografia…")
        case .readingSignatureImage: afiseazaPas("Se citește imaginea semnăturii…")
        case .verifyingPassiveAuth:  afiseazaPas("Se verifică datele…")
        case .verifyingPin:          afiseazaPas("Se verifică PIN-ul…")
        case .readingIdentity:       afiseazaPas("Se citește identitatea…")
        case .verifyingActiveAuth:   afiseazaPas("Se verifică cipul…")
        @unknown default: break
        }
    }
```

</TabItem>
</Tabs>

## Rezultatul autentificării pasive

`result.passiveAuth` este întotdeauna populat:

| Status | Semnificație |
|--------|-------------|
| `Valid` | Datele sunt autentice — emise de MAI, nemodificate |
| `Invalid` | Verificarea hash-ului sau a lanțului de certificate a eșuat |
| `notSupported` (doar iOS) | SOD-ul nu a putut fi citit de pe card. Android raportează același caz ca `Invalid` |

Dacă `passiveAuth` este `Valid` și identitatea a fost citită, `result.claim` este un `CeiIdentityClaim`. Obiectul în sine nu este semnat: conține materialul criptografic pe care backend-ul tău trebuie să îl verifice. În modul demo, `result.claim` este întotdeauna `null` (`nil` pe iOS).
