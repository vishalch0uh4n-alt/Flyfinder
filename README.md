# ✈️ FlyFinder – Smart Flight Search & Comparison Platform

FlyFinder is a personal flight search and comparison platform designed to help travellers explore flight options, compare fares, and make smarter travel decisions.

It combines flexible flight search, manual fare entry, intelligent recommendations, multi-currency price analysis, and comparison tools in one interface.

The goal is simple: make flight research easier, more transparent, and more convenient.

## 🚀 Features

### 🔎 Flight Search
- Search flights using origin and destination airports.
- Airport autocomplete with IATA airport codes.
- One-way and round-trip search options.
- Select travel dates, passengers, and cabin class.
- Filter by stops, budget, airlines, and direct flights.
- Flexible date search support.

### 🧠 Intelligent Flight Recommendations
- Transparent flight recommendation scoring (0–100).
- Compare flights based on price, duration, stops, baggage, and comfort.
- Multiple recommendation categories:
  - Best Overall
  - Cheapest
  - Fastest
  - Best Direct
  - Best Baggage Value
  - Best Comfort
  - Best Budget
- Traveller profiles such as Budget, Balanced, Comfort, Time-Saving, and Baggage-Focused.
- Clear score breakdowns, advantages, and trade-offs.

### 📊 Flight Comparison & Analysis
- Compare multiple flight offers side by side.
- Detailed comparison matrix.
- Price and duration analysis.
- Route and trip-direction grouping.
- Currency conversion for supported currencies.
- Identify the best options based on different travel priorities.

### 📝 Manual Flight Entry & Quick Paste
- Add flight offers manually.
- Paste flight details from other websites or messages.
- Extract airline, flight number, route, dates, timings, duration, stops, and fares.
- Review ambiguous or missing information before saving.
- Duplicate and validation checks.

### 🌐 External Flight Search
Quickly explore flight options through external platforms:
- Google Flights
- Skyscanner
- KAYAK
- MakeMyTrip
- ixigo
- Airline websites

### 💾 Data Management
- Save flight offers and search history locally.
- Manage favourites and saved comparisons.
- Export comparison data as CSV.
- Track price snapshots.

### 🔐 Transparency & Data Reliability
- Distinguishes live, manually entered, estimated, and unverified fares.
- Displays data timestamps and source information where available.
- Does not fabricate flight prices or availability.
- Includes a public website compliance inspection feature.

## 🛠️ Tech Stack

- **Frontend:** React
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Data Storage:** Browser LocalStorage
- **Build Tool:** Vite
- **Currency Conversion:** ExchangeRate-API Open Access with fallback support

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:
- Node.js
- npm
- Git

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/vishalch0uh4n-alt<img width="1911" height="943" alt="Screenshot 2026-12-17 214139" src="https://github.com/user-attachments/assets/c9a6f3ec-0b3f-4410-8595-0049d4976e3e" />
<img width="1911" height="945" alt="Screenshot 2026-12-17 214111" src="https://github.com/user-attachments/assets/7ad595cc-ee92-4f16-af33-51c2be6a1fe2" />
/flyfinder.git
   ```

2. Navigate to the project directory:

   ```bash
   cd flyfinder
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL displayed in your terminal.

## 📁 Project Structure

```text
flyfinder/
├── public/
├── src/
│   ├── components/
│   ├── utils/
│   ├── types/
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

*The structure above is illustrative; actual folders and files may vary.*

## ⚠️ Important Note

FlyFinder is a flight research and comparison tool, not a flight-booking platform.

It does not independently guarantee live fare availability or booking prices. Flight information entered manually or obtained from external sources should always be verified on the respective airline or booking website before making a reservation.

Saved data is stored locally in the browser and is not automatically synchronised across devices.

## 🎯 Project Objective

The objective of FlyFinder is to explore how intelligent recommendation systems, data analysis, and modern web technologies can improve everyday decision-making.

This project is also an ongoing learning experience in frontend development, TypeScript, data processing, and recommendation algorithms.

## 👨‍💻 Author

Developed as a personal technology project.

**Project:** FlyFinder  
**Focus:** Travel Technology · Flight Comparison · Recommendation Systems · Data Analysis

---

⭐ If you find this project interesting, consider giving the repository a star!
