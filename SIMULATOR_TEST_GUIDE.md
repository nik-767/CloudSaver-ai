# 🧪 Simulator Testing Guide

## ✅ What I Fixed

1. **Removed double dollar sign** in badge display
2. **Added async delay** to match API behavior pattern
3. **Added console logging** for debugging
4. **Created diagnostic tool** (`check-simulator.html`)

## 🔍 Step-by-Step Testing

### Step 1: Verify Imported Data

**Open diagnostic tool:**
```
c:\Users\admin\OneDrive\Desktop\hackthron 2\cloudsaver-ai\check-simulator.html
```

**Check:**
- ✅ Data Status should show "IMPORTED"
- ✅ Record count should show "4 records"
- ✅ Total Cost should show "$252.95"
- ✅ Table should list your EC2, S3, RDS, Lambda

**Actions:**
- Click **"Run Simulator Tests"** button
- Verify all 5 scenarios show results
- Each should show Current Cost → Projected Cost → Savings

### Step 2: Test in Browser Console

1. **Open the app**: http://localhost:3000
2. **Press F12** to open Developer Tools
3. **Go to Console tab**
4. **Navigate to Simulator** page (sidebar)

**You should see:**
```
✅ Simulator: Imported data detected {records: 4, totalCost: 252.95}
```

If you see:
```
ℹ️ Simulator: No imported data found, will use API
```
Then your data isn't imported yet. Go to Data Import page first.

### Step 3: Run a Simulation

**On Simulator page:**

1. **Check for blue badge** at top:
   ```
   [Using Imported Data ($252.95)]
   ```

2. **Select a scenario** (try "Schedule Start/Stop")

3. **Enter parameters** (if needed):
   - For Schedule: Enter `12` hours off per day

4. **Click "Run Simulation"**

5. **Watch console** - you should see:
   ```
   🧪 Running local simulation: {scenario: "schedule_resources", params: {hours_off_per_day: 12}, dataRecords: 4}
   ✅ Simulation result: {current_cost: 252.95, projected_cost: 126.475, savings: 126.475, ...}
   ✅ Simulation completed (toast message)
   ```

6. **Check results on page**:
   - **Current Cost**: $252.95
   - **Projected Cost**: $126.48
   - **Total Savings**: $126.48 (50.0%)
   - **Pie Chart**: Should show split
   - **Scenario Details**: JSON with hours_off_per_day: 12

## 📊 Expected Results for Each Scenario

### With Your Data ($252.95 total):

| Scenario | Expected Savings | Percentage |
|----------|------------------|------------|
| ⏸️ Shutdown Idle | **$75.89** | 30% |
| 📉 Downsize Underutilized | **$101.18** | 40% |
| 🗑️ Remove Orphaned | **$37.94** | 15% |
| 📋 Reserved (35% discount) | **$88.53** | 35% |
| ⏰ Schedule (12 hrs off) | **$126.48** | 50% |

## 🐛 Troubleshooting

### Issue: Badge not showing

**Check:**
1. Open console, look for import message
2. Verify data in localStorage: `check-simulator.html`
3. Hard refresh: `Ctrl + Shift + R`

**Fix:**
- Go to Data Import page
- Re-upload your JSON file
- Refresh Simulator page

### Issue: Simulation button does nothing

**Check console for errors:**
- Press F12 → Console tab
- Click "Run Simulation"
- Look for red error messages

**Common causes:**
- Parameters not filled (Reserved/Schedule need input)
- API error (shouldn't happen with imported data)
- JavaScript error

### Issue: Wrong numbers showing

**Verify imported data:**
1. Open `check-simulator.html`
2. Check "Your Imported Data" table
3. Verify costs match your JSON:
   - EC2: $120.50
   - S3: $35.75
   - RDS: $78.30
   - Lambda: $18.40

**If wrong:**
- Clear data (button in diagnostic tool)
- Re-import correct JSON file

### Issue: Still using demo data

**Check localStorage:**
```javascript
// In browser console:
localStorage.getItem('dataSource')  // Should return: "imported"
localStorage.getItem('importedCloudData')  // Should show your JSON data
```

**If empty:**
- Import process failed
- Use Data Import page again
- Check console for errors during import

## 🎯 Quick Test Checklist

- [ ] Diagnostic tool shows 4 records, $252.95
- [ ] Simulator page shows blue badge
- [ ] Console shows "Imported data detected"
- [ ] Can click scenario buttons
- [ ] Can enter parameters (Schedule/Reserved)
- [ ] "Run Simulation" button works
- [ ] Results appear (3 colored cards)
- [ ] Pie chart displays
- [ ] Scenario details show JSON
- [ ] Toast message appears: "Simulation completed"

## 📸 What Success Looks Like

### Top of Page:
```
┌─────────────────────────────────────────────────────────┐
│  Savings Simulator     [Using Imported Data ($252.95)]  │
│  Model "what if" scenarios...                           │
└─────────────────────────────────────────────────────────┘
```

### After Running Schedule (12 hrs):
```
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ Current Cost     │  │ Projected Cost   │  │ Total Savings    │
│   $252.95        │  │   $126.48        │  │   $126.48        │
│                  │  │                  │  │   50.0%          │
└──────────────────┘  └──────────────────┘  └──────────────────┘

Pie Chart:
  🔵 Current Cost: $252.95 (50%)
  🟣 Savings: $126.48 (50%)

Scenario Details:
{
  "scenario": "Schedule Start/Stop",
  "hours_off_per_day": 12,
  "savings_percentage": "50.0%",
  "affected_resources": 4,
  "monthly_savings": 126.475
}
```

## 🔧 Developer Console Commands

### Check if data loaded:
```javascript
localStorage.getItem('dataSource')
```

### View imported data:
```javascript
JSON.parse(localStorage.getItem('importedCloudData'))
```

### Calculate total cost:
```javascript
JSON.parse(localStorage.getItem('importedCloudData')).reduce((sum, r) => sum + r.cost, 0)
```

### Clear and reset:
```javascript
localStorage.removeItem('importedCloudData')
localStorage.removeItem('dataSource')
location.reload()
```

## 🎬 Demo Script for Presentation

> "Let me show you the Savings Simulator with our imported data..."
> 
> *Open Simulator page*
> 
> "Notice the blue badge showing we're using our real data - $252.95 total cost."
> 
> *Click Schedule Start/Stop*
> 
> "Let's see what we'd save by shutting down non-production environments 12 hours per day..."
> 
> *Enter 12 in Hours Off Per Day*
> 
> *Click Run Simulation*
> 
> "The simulator runs instantly using our imported data... and there we go!"
> 
> *Point to results*
> 
> "We'd save $126 per month - that's 50% savings - just by scheduling resources. The pie chart shows current cost versus savings, and we get detailed implementation notes."
> 
> *Click Reserved Instances*
> 
> "Now let's try Reserved Instances..."
> 
> *Enter 40% discount*
> 
> *Click Run Simulation*
> 
> "With a 40% discount, we'd save $101 per month, over $1,200 per year."

## ✅ Verification Complete

If all tests pass, your Simulator is working perfectly with imported data!

**All 6 pages now support imported data:**
1. ✅ Dashboard
2. ✅ Recommendations
3. ✅ Forecasts
4. ✅ Budgets
5. ✅ Automations
6. ✅ Simulator

**Your CloudSaver AI is ready for demo! 🚀**
