# 🛒 SmartMart --- Supermarket Information System

**SmartMart** is a web-based supermarket management system designed to
simplify and organize daily store operations. The application helps
administrators manage products, inventory, suppliers, customers,
cashiers, purchases, and sales through an integrated interface.

## ✨ Features

-   **Dashboard** --- View an overview of supermarket operations and
    business information.
-   **Product Management** --- Add, view, update, and manage product
    details, prices, stock, and images.
-   **Category Management** --- Organize products by category.
-   **Inventory Management** --- Monitor product stock and stock
    movements.
-   **Supplier Management** --- Store and manage supplier information.
-   **Customer & Membership Management** --- Manage customer data and
    membership discounts.
-   **Cashier Management** --- Add and manage cashier information.
-   **Point of Sale (POS)** --- Select products, manage the cart, and
    process cash payments.
-   **Purchase Management** --- Record purchases from suppliers and
    update product stock.
-   **Sales Management** --- Store sales transactions and transaction
    details.
-   **Reports** --- View sales, purchasing, and inventory information.
-   **Database Integration** --- Store and manage application data using
    MySQL and Prisma ORM.

## 🛠️ Tech Stack

  Technology     Usage
  -------------- --------------------------
  Next.js        Full-stack web framework
  React.js       User interface
  TypeScript     Type-safe development
  Tailwind CSS   Styling
  Prisma ORM     Database management
  MySQL          Relational database
  Lucide React   Icons
  Recharts       Data visualization

## 📂 Project Structure

``` text
smartmart/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── public/
│   ├── images/
│   └── uploads/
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
│   ├── data/
│   ├── lib/
│   └── types/
├── .gitignore
├── package.json
└── README.md
```

## 🚀 Getting Started

### 1. Clone Repository

``` bash
git clone https://github.com/rennero/smartmarket.git
```

### 2. Navigate to Project

``` bash
cd smartmarket
```

### 3. Install Dependencies

``` bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root:

``` env
DATABASE_URL="mysql://username:password@127.0.0.1:3306/smartmart_db"
```

Replace the database credentials with your local MySQL configuration.
Keep `.env` private and do not commit it to Git.

### 5. Generate Prisma Client and Set Up Database

``` bash
npx prisma generate
npx prisma migrate dev
```

Use a MySQL database for the project and make sure the database exists
before running migrations.

### 6. Start Development Server

``` bash
npm run dev
```

Open <http://localhost:3000> in your browser.

## 🗄️ Database

The application uses **MySQL** with **Prisma ORM** to manage relational
data.

Main database models:

-   **Kategori** --- Stores product categories.
-   **Produk** --- Stores product information, prices, images, and
    stock.
-   **Pemasok** --- Stores supplier information.
-   **Pembelian** --- Stores purchase transaction records.
-   **RincianPembelian** --- Stores purchased product details.
-   **Pelanggan** --- Stores customer and membership information.
-   **Kasir** --- Stores cashier information.
-   **Penjualan** --- Stores sales transaction records.
-   **RincianPenjualan** --- Stores sold product details.

## 🎯 Project Goals

This project aims to provide a practical digital solution for
supermarket businesses by improving inventory control, transaction
processing, and data organization through web technology.
