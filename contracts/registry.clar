(define-constant ERR-UNAUTHORIZED u100)
(define-constant ERR_SUPPLY_EXISTS u101)
(define-constant ERR_SUPPLY_NOT_FOUND u102)
(define-constant ERR_INVALID_SUPPLY_ID u103)
(define-constant ERR_INVALID_DESCRIPTION u104)
(define-constant ERR_INVALID_QUANTITY u105)
(define-constant ERR_INVALID_EXPIRATION u106)
(define-constant ERR_INVALID_HASH u107)
(define-constant ERR_INVALID_STATUS u108)
(define-constant ERR_INVALID_LOCATION u109)
(define-constant ERR_INVALID_CATEGORY u110)
(define-constant ERR_INVALID_BATCH_NUMBER u111)
(define-constant ERR_INVALID_MANUFACTURER u112)
(define-constant ERR_INVALID_UPDATE_PARAM u113)
(define-constant ERR_MAX_SUPPLIES_EXCEEDED u114)
(define-constant ERR_AUTHORITY_NOT_VERIFIED u115)
(define-constant ERR_INVALID_MIN_QUANTITY u116)
(define-constant ERR_INVALID_MAX_QUANTITY u117)
(define-constant ERR_SUPPLY_EXPIRED u118)
(define-constant ERR_INVALID_TIMESTAMP u119)
(define-constant ERR_ROLE_NOT_SET u120)

(define-data-var next-supply-id uint u0)
(define-data-var max-supplies uint u10000)
(define-data-var registration-fee uint u500)
(define-data-var authority-contract (optional principal) none)

(define-map supplies
  { supply-id: (string-ascii 64) }
  {
    description: (string-ascii 256),
    quantity: uint,
    min-quantity: uint,
    max-quantity: uint,
    expiration-date: uint,
    supplier: principal,
    authenticity-hash: (buff 32),
    created-at: uint,
    status: (string-ascii 20),
    location: (string-ascii 128),
    category: (string-ascii 50),
    batch-number: (string-ascii 64),
    manufacturer: (string-ascii 128)
  }
)

(define-map supplies-by-hash
  { authenticity-hash: (buff 32) }
  (string-ascii 64)
)

(define-map supply-updates
  { supply-id: (string-ascii 64) }
  {
    update-description: (string-ascii 256),
    update-quantity: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-supply (id (string-ascii 64)))
  (map-get? supplies { supply-id: id })
)

(define-read-only (get-supply-updates (id (string-ascii 64)))
  (map-get? supply-updates { supply-id: id })
)

(define-read-only (is-supply-registered (hash (buff 32)))
  (is-some (map-get? supplies-by-hash { authenticity-hash: hash }))
)

(define-private (validate-supply-id (id (string-ascii 64)))
  (if (and (> (len id) u0) (<= (len id) u64))
      (ok true)
      (err ERR_INVALID_SUPPLY_ID))
)

(define-private (validate-description (desc (string-ascii 256)))
  (if (and (> (len desc) u0) (<= (len desc) u256))
      (ok true)
      (err ERR_INVALID_DESCRIPTION))
)

(define-private (validate-quantity (qty uint))
  (if (> qty u0)
      (ok true)
      (err ERR_INVALID_QUANTITY))
)

(define-private (validate-min-quantity (min-qty uint))
  (if (>= min-qty u0)
      (ok true)
      (err ERR_INVALID_MIN_QUANTITY))
)

(define-private (validate-max-quantity (max-qty uint))
  (if (> max-qty u0)
      (ok true)
      (err ERR_INVALID_MAX_QUANTITY))
)

(define-private (validate-expiration (exp uint))
  (if (> exp block-height)
      (ok true)
      (err ERR_INVALID_EXPIRATION))
)

(define-private (validate-hash (h (buff 32)))
  (if (is-eq (len h) u32)
      (ok true)
      (err ERR_INVALID_HASH))
)

(define-private (validate-status (stat (string-ascii 20)))
  (if (or (is-eq stat "active") (is-eq stat "inactive") (is-eq stat "expired"))
      (ok true)
      (err ERR_INVALID_STATUS))
)

(define-private (validate-location (loc (string-ascii 128)))
  (if (and (> (len loc) u0) (<= (len loc) u128))
      (ok true)
      (err ERR_INVALID_LOCATION))
)

(define-private (validate-category (cat (string-ascii 50)))
  (if (or (is-eq cat "vaccine") (is-eq cat "PPE") (is-eq cat "equipment") (is-eq cat "medicine"))
      (ok true)
      (err ERR_INVALID_CATEGORY))
)

(define-private (validate-batch-number (batch (string-ascii 64)))
  (if (and (> (len batch) u0) (<= (len batch) u64))
      (ok true)
      (err ERR_INVALID_BATCH_NUMBER))
)

(define-private (validate-manufacturer (manu (string-ascii 128)))
  (if (and (> (len manu) u0) (<= (len manu) u128))
      (ok true)
      (err ERR_INVALID_MANUFACTURER))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR_INVALID_TIMESTAMP))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR_UNAUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR_AUTHORITY_NOT_VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-max-supplies (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR_MAX_SUPPLIES_EXCEEDED))
    (asserts! (is-some (var-get authority-contract)) (err ERR_AUTHORITY_NOT_VERIFIED))
    (var-set max-supplies new-max)
    (ok true)
  )
)

(define-public (set-registration-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR_INVALID_UPDATE_PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR_AUTHORITY_NOT_VERIFIED))
    (var-set registration-fee new-fee)
    (ok true)
  )
)

(define-public (register-supply
  (supply-id (string-ascii 64))
  (description (string-ascii 256))
  (quantity uint)
  (min-quantity uint)
  (max-quantity uint)
  (expiration-date uint)
  (authenticity-hash (buff 32))
  (status (string-ascii 20))
  (location (string-ascii 128))
  (category (string-ascii 50))
  (batch-number (string-ascii 64))
  (manufacturer (string-ascii 128))
)
  (let (
        (current-id (var-get next-supply-id))
        (current-max (var-get max-supplies))
        (authority (var-get authority-contract))
        (caller tx-sender)
      )
    (asserts! (< current-id current-max) (err ERR_MAX_SUPPLIES_EXCEEDED))
    (try! (validate-supply-id supply-id))
    (try! (validate-description description))
    (try! (validate-quantity quantity))
    (try! (validate-min-quantity min-quantity))
    (try! (validate-max-quantity max-quantity))
    (try! (validate-expiration expiration-date))
    (try! (validate-hash authenticity-hash))
    (try! (validate-status status))
    (try! (validate-location location))
    (try! (validate-category category))
    (try! (validate-batch-number batch-number))
    (try! (validate-manufacturer manufacturer))
    (asserts! (is-none (map-get? supplies { supply-id: supply-id })) (err ERR_SUPPLY_EXISTS))
    (asserts! (is-none (map-get? supplies-by-hash { authenticity-hash: authenticity-hash })) (err ERR_SUPPLY_EXISTS))
    (let ((authority-recipient (unwrap! authority (err ERR_AUTHORITY_NOT_VERIFIED))))
      (try! (stx-transfer? (var-get registration-fee) caller authority-recipient))
    )
    (map-set supplies { supply-id: supply-id }
      {
        description: description,
        quantity: quantity,
        min-quantity: min-quantity,
        max-quantity: max-quantity,
        expiration-date: expiration-date,
        supplier: caller,
        authenticity-hash: authenticity-hash,
        created-at: block-height,
        status: status,
        location: location,
        category: category,
        batch-number: batch-number,
        manufacturer: manufacturer
      }
    )
    (map-set supplies-by-hash { authenticity-hash: authenticity-hash } supply-id)
    (var-set next-supply-id (+ current-id u1))
    (print { event: "supply-registered", id: supply-id })
    (ok supply-id)
  )
)

(define-public (update-supply
  (supply-id (string-ascii 64))
  (update-description (string-ascii 256))
  (update-quantity uint)
  (update-status (string-ascii 20))
)
  (let ((supply (map-get? supplies { supply-id: supply-id })))
    (match supply
      s
        (begin
          (asserts! (is-eq (get supplier s) tx-sender) (err ERR_UNAUTHORIZED))
          (try! (validate-description update-description))
          (try! (validate-quantity update-quantity))
          (try! (validate-status update-status))
          (asserts! (<= block-height (get expiration-date s)) (err ERR_SUPPLY_EXPIRED))
          (map-set supplies { supply-id: supply-id }
            (merge s {
              description: update-description,
              quantity: update-quantity,
              status: update-status,
              created-at: block-height
            })
          )
          (map-set supply-updates { supply-id: supply-id }
            {
              update-description: update-description,
              update-quantity: update-quantity,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "supply-updated", id: supply-id })
          (ok true)
        )
      (err ERR_SUPPLY_NOT_FOUND)
    )
  )
)

(define-public (get-supply-count)
  (ok (var-get next-supply-id))
)

(define-public (check-supply-existence (id (string-ascii 64)))
  (ok (is-some (map-get? supplies { supply-id: id })))
)

(define-public (verify-supply-expiration (id (string-ascii 64)))
  (let ((supply (map-get? supplies { supply-id: id })))
    (match supply
      s
        (if (> block-height (get expiration-date s))
            (ok "expired")
            (ok "valid"))
      (err ERR_SUPPLY_NOT_FOUND)
    )
  )
)

(define-public (deactivate-supply (id (string-ascii 64)))
  (let ((supply (map-get? supplies { supply-id: id })))
    (match supply
      s
        (begin
          (asserts! (is-eq (get supplier s) tx-sender) (err ERR_UNAUTHORIZED))
          (map-set supplies { supply-id: id }
            (merge s { status: "inactive" })
          )
          (ok true)
        )
      (err ERR_SUPPLY_NOT_FOUND)
    )
  )
)