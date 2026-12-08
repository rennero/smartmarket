# SmartMart --- Supermarket Information System

SmartMart is a web-based application for managing supermarket
operations, including products, inventory, purchasing, sales, and
cashier activities.

## Features

-   Dashboard and reports
-   Product and category management
-   Supplier, customer, and cashier management
-   Point of Sale (POS) and cash payments
-   Purchasing and sales transactions
-   Inventory and stock management
-   Product image uploads

## Tech Stack

-   **Frontend:** Next.js, TypeScript, Tailwind CSS
-   **Backend:** Next.js Route Handlers
-   **ORM:** Prisma
-   **Database:** MySQL
-   **UI:** Lucide React, Recharts

## Database

Main tables: `kategori`, `produk`, `pemasok`, `pembelian`,
`rincian_pembelian`, `pelanggan`, `kasir`, `penjualan`, and
`rincian_penjualan`.

## Project Structure

``` text
smartmart/
├── prisma/
├── public/
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── dashboard/
│   │   ├── pos/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── customers/
│   │   ├── cashiers/
│   │   ├── suppliers/
│   │   ├── purchases/
│   │   ├── sales/
│   │   ├── inventory/
│   │   └── reports/
│   ├── components/
│   ├── context/
│   ├── lib/
│   └── types/
├── package.json
└── README.md
```

## Project Status

Core features and database integration have been implemented and tested
in local development. Authentication, security hardening, and deployment
preparation should be completed before production use.

## Notes

Keep `.env`, database credentials, and other secrets out of version
control.
