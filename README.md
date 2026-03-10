# Cyprus Closet Swap 👗♻️

**Cyprus Closet Swap** is a modern, high-performance peer-to-peer marketplace designed for sustainable fashion in Cyprus. Built with a robust technical stack, it features a seamless user experience for buying, selling, and swapping items.

## 🚀 Vision
To create a circular economy for fashion in Cyprus, making it easy and secure for individuals to give their clothes a second life.

## 🛠️ Technical Stack
- **Frontend**: [React 18](https://reactjs.org/), [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Backend / Database**: [Supabase](https://supabase.com/) (Auth, PostgreSQL, Edge Functions)
- **Payments**: [Stripe](https://stripe.com/) (Integrated Wallet & Payout System)

## ✨ Key Features
- **User Authentication**: Secure Login/Signup with social login support and hCaptcha protection.
- **Marketplace Logic**: Advanced search and filtering by brand, category, size, and condition.
- **Integrated Wallet System**: Specialized wallet for users to manage earnings from sales and handle payouts via IBAN.
- **Secure Payments**: 48-hour payment hold system to ensure delivery before releasing funds to sellers.
- **Real-time Messaging**: Direct communication between buyers and sellers.
- **Mobile Responsive**: Fully optimized for various screen sizes.

## 📦 Local Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/cyprus-closet-swap.git
   cd cyprus-closet-swap
   ```

2. **Install dependencies**:
   ```bash
   npm install
   # or
   pnpm install
   # or
   bun install
   ```

3. **Environment Variables**:
   Copy `.env.example` to `.env` and fill in your Supabase and Stripe credentials.
   ```bash
   cp .env.example .env
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

---
*Note: This project was developed as a showcase of full-stack engineering capabilities, focusing on marketplace architecture and real-world payment integrations.*
