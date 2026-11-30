# Design–Redesign Prototype: Train Booking Generative UI

A mobile-friendly prototype exploring **Generative UI** for a train-booking app. It specifically reimagines the moment when a search returns **"No trains found"**, adapting the layout and wording to different user needs while keeping safety-critical data (fares, timings, seat availability, booking flow) strictly preserved.

---

## 🚀 How to Open the Prototype (Simple Steps)

The prototype is currently running on your computer!

1. Open your web browser (Safari, Chrome, or Edge).
2. Go to: **[http://localhost:8000](http://localhost:8000)**
3. To view on your phone (on the same Wi-Fi):
   - Find your Mac's IP address (System Settings > Wi-Fi > Details > IP Address).
   - On your phone browser, open: `http://<YOUR-MAC-IP>:8000`

---

## 🎬 How to Test and Present (Demo Bar)

At the top of the screen on desktop, there is a **Presentation Demo Bar** with 1-click presets:

### 1. The Redesign Moment (No Direct Trains)
- Click **🔴 Varkala → Kolkata (Wed: No Direct)**
- Because no direct train runs on Wednesday, the app triggers the **redesigned "Alternate Paths" screen**.
- **Student View**:
  - Interactive Leaflet map showing Varkala, Kollam, Trivandrum, Bengaluru hub, and Kolkata with transfer lines and distances.
  - 30-Day mini calendar strip: green dots highlight the exact days with direct trains (tap any Saturday to re-run).
  - Categorized comparison cards with tags (`Cheapest`, `Closest Station`, `Comfortable Layover`).
- **Older User View**:
  - Click **👤 Older User View** in the top bar.
  - Notice the single reassuring sentence: *"There is no train from Varkala on Wednesday."*
  - Up to two clear choices with large text:
    - Choice 1 (Nearby Station with available seats): *"Kollam. 36 minutes away. A train leaves today at 18:10. Seats are available."*
    - Choice 2 (Another Day): *"Saturday. A direct train leaves at 06:05 am. No seats. Waiting list 19."*
  - Big **"Book this train"** buttons.
  - Tap **🔊 Read this aloud** to hear natural speech narration using the browser's built-in speech.

### 2. The Unchanged Normal Screen
- Click **🟢 Pune → Sealdah (Direct Train)**
- Because Azad Hind Express runs daily, it shows the **standard IRCTC train card** with SL, 3A, and 2A class cards, unchanged.

### 3. The Booking Screen
- Tap any class card (e.g. SL ₹845) or any "Book this" button.
- It opens Screen 4: **Booking (Unchanged Screen)**.
- Clearly states: *"🔒 Unchanged screen — Identical for every user"* and *"⚠️ Payment not connected"*.

---

## 🎨 How to Customize the Design (For Design Students)

All design variables are cleanly organized in one single file:
👉 **[`css/theme.css`](css/theme.css)**

You can adjust:
- **Colors**: `--color-primary`, `--color-cta`, `--color-bg-app`, etc.
- **Typography & Font Sizes**: `--font-family-base`, `--older-font-size-base`, etc.
- **Card Corners & Spacing**: `--radius-md`, `--radius-lg`, `--space-md`, etc.

Any change made to `css/theme.css` immediately updates the look of all screens!

---

## 🔑 How to Add the Free Gemini AI Key (Optional)

The prototype works **100% out of the box** using the built-in layout engine with no key required!

If you want the real Gemini AI model to dynamically rephrase the sentences and prioritize choices live:
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Click **Create API Key** (free, no credit card required).
3. In the prototype, click the **🔑 Key** button in the top demo bar.
4. Paste your key and click **Save Key**.
5. The button will switch to **✨ AI Active (Gemini)**!

---

## 🛡️ Design Guardrails (What Must Stay Exactly as It Is)

1. **Fares & Timings**: Fares and departure/arrival times are strictly calculated by the core engine and can never be modified or fabricated by AI.
2. **Seat Availability**: Seat availability is hard factual data. It is never estimated or rounded.
3. **Booking & Payment**: The booking form and payment notice remain 100% fixed and identical for all personas.
