# Security Specification — Alexy Talks

## Data Invariants
1. Somente as contas autenticadas com Google e e-mail verificado `alexystudys@gmail.com` ou `alexytalksbs@gmail.com` podem ler (`get`, `list`) ou escrever (`create`, `update`, `delete`) qualquer documento pertencente ao seu próprio `ownerId == request.auth.uid`.
2. Todo documento em `students`, `lessons`, `makeups`, `notes`, `payments`, `expenses`, `levelHistory` e `settings` deve possuir `ownerId == request.auth.uid`.
3. Toda criação valida `createdAt == request.time` e `updatedAt == request.time`; toda atualização mantém `ownerId` e `createdAt` imutáveis e exige `updatedAt == request.time`.
4. Todos os IDs de caminho são validados por `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, máx 128 caracteres) em operações de documento único.
5. Nenhuma query `list` delega filtro ao cliente sem validação em `resource.data.ownerId == request.auth.uid` e `isAlexyOwner()`.
6. Todas as strings e arrays possuem limites estritos de tamanho (`size() <= MAX`).

## The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/students`**: `request.auth == null` -> DENIED.
2. **Wrong Google email**: `request.auth.token.email == 'intruder@gmail.com'`, `email_verified: true` -> DENIED.
3. **Unverified email spoofing**: `request.auth.token.email == 'alexystudys@gmail.com'`, `email_verified: false` -> DENIED.
4. **Shadow field on student create**: `{ ...validStudent, isAdmin: true }` -> DENIED via `keys().hasOnly(...)`.
5. **OwnerId spoofing on lesson create**: `{ ...validLesson, ownerId: 'other_uid' }` -> DENIED.
6. **Fake client timestamp on create**: `{ ...validPayment, createdAt: '2027-01-01T00:00:00Z' }` -> DENIED via `createdAt == request.time`.
7. **Mutating `ownerId` or `createdAt` on update**: `{ ...validStudent, ownerId: 'new_uid' }` -> DENIED.
8. **ID Poisoning on path variable**: `/students/${'a'.repeat(500)}` -> DENIED via `isValidId()`.
9. **Type poisoning on payment amount**: `{ ...validPayment, amount: '500' }` or `amount: -100` -> DENIED.
10. **Unbounded array injection on note links**: `{ ...validNote, links: Array(25).fill('https://x.com') }` -> DENIED via `links.size() <= 10`.
11. **Invalid lesson status enum**: `{ ...validLesson, status: 'hacked' }` -> DENIED.
12. **Reading/writing `/settings/other_uid`**: `settingId != request.auth.uid` -> DENIED.
