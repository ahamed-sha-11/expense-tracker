// Creates a demo account full of realistic sample data, using only the public API.
// Run from the frontend folder, with the backend up:   node scripts/seed-demo.mjs
// Change the API address with:   API_URL=http://127.0.0.1:8080 node scripts/seed-demo.mjs
//
// The account details are listed in docs/dummy-accounts.md. It's a fake local test account.

const API_URL = process.env.API_URL ?? "http://127.0.0.1:8080";

const ACCOUNT = {
  email: "asha@example.com",
  username: "asha",
  password: "LeafDemo2026!",
  timezone: "Asia/Kolkata",
};

const FIRST_MONTH = { year: 2026, month: 6 }; // data runs from 1 June 2026 up to now
const INCOME = 1;
const EXPENSE = 2;
const OWED_TO_ME = -2;
const I_OWE = -3;

// ---------- A repeatable random number generator, so every run makes the same data ----------

let seed = 20261206;

function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function between(low, high) {
  return low + Math.floor(random() * (high - low + 1));
}

function rupees(low, high) {
  // Most real amounts end in whole rupees; some have paise
  const whole = between(low, high);
  if (random() < 0.3) {
    return (whole + between(1, 99) / 100).toFixed(2);
  }
  return String(whole);
}

function pick(list) {
  return list[Math.floor(random() * list.length)];
}

// ---------- Talking to the API ----------

let token = null;

async function call(method, path, body, isForm) {
  const headers = {};
  let payload = undefined;

  if (token !== null) {
    headers.Authorization = "Bearer " + token;
  }
  if (isForm) {
    payload = new URLSearchParams(body);
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const response = await fetch(API_URL + path, { method: method, headers: headers, body: payload });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(method + " " + path + " failed with " + response.status + ": " + text);
  }
  if (text === "") {
    return null;
  }
  return JSON.parse(text);
}

// ---------- Dates, in India time ----------

function pad(value) {
  return String(value).padStart(2, "0");
}

// Sent without a timezone: the backend reads it in the account's own timezone
function dateTime(year, month, day, hour, minute) {
  return year + "-" + pad(month) + "-" + pad(day) + "T" + pad(hour) + ":" + pad(minute) + ":00";
}

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function nowInIndia() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = Number(part.value);
    }
  }
  return values;
}

// A comparable number for a moment, so future-dated entries can be skipped
function stamp(year, month, day, hour, minute) {
  return ((((year * 100 + month) * 100 + day) * 100 + hour) * 100) + minute;
}

// ---------- What a month of someone's money looks like ----------

function planMonth(year, month, categoryIds) {
  const lastDay = daysInMonth(year, month);
  const plan = [];

  function add(day, hour, minute, type, category, amount, note) {
    plan.push({ year, month, day: Math.min(day, lastDay), hour, minute, type, category, amount, note });
  }

  function randomTime() {
    return { hour: between(8, 22), minute: between(0, 11) * 5 };
  }

  // Regular income and bills
  add(1, 10, 0, INCOME, categoryIds.Salary, "85000", "Salary");
  add(2, 9, 30, EXPENSE, categoryIds.Rent, "22000", "House rent");
  add(5, 11, 15, EXPENSE, categoryIds.Utilities, rupees(1100, 2400), "Electricity bill");
  add(8, 19, 0, EXPENSE, categoryIds.Utilities, "999", "Mobile and internet");
  add(10, 7, 0, EXPENSE, categoryIds.Subscriptions, "649", "Netflix");
  add(15, 7, 0, EXPENSE, categoryIds.Subscriptions, "119", "Spotify");

  // Groceries every few days
  for (let day = between(1, 3); day <= lastDay; day = day + between(3, 5)) {
    const time = randomTime();
    const note = pick(["Weekly vegetables", "Milk and bread", "Supermarket run", "Fruits", "Rice and dal", "BigBasket order"]);
    add(day, time.hour, time.minute, EXPENSE, categoryIds.Groceries, rupees(250, 2600), note);
  }

  // Getting around
  const rides = between(10, 16);
  for (let count = 0; count < rides; count++) {
    const time = randomTime();
    const note = pick(["Metro card top-up", "Auto to office", "Uber home", "Bus pass", "Rapido ride"]);
    add(between(1, lastDay), time.hour, time.minute, EXPENSE, categoryIds.Transport, rupees(40, 450), note);
  }
  for (let count = 0; count < 2; count++) {
    const time = randomTime();
    add(between(1, lastDay), time.hour, time.minute, EXPENSE, categoryIds.Fuel, rupees(1400, 2600), "Full tank");
  }

  // Eating
  const deliveries = between(5, 10);
  for (let count = 0; count < deliveries; count++) {
    const note = pick(["Swiggy dinner", "Zomato lunch", "Pizza night", "Biryani order"]);
    add(between(1, lastDay), between(12, 22), between(0, 11) * 5, EXPENSE, categoryIds["Food delivery"], rupees(180, 700), note);
  }
  const meals = between(2, 4);
  for (let count = 0; count < meals; count++) {
    const note = pick(["Dinner with friends", "Weekend brunch", "Team lunch", "Cafe catch-up"]);
    add(between(1, lastDay), between(12, 22), between(0, 11) * 5, EXPENSE, categoryIds["Eating out"], rupees(500, 2400), note);
  }

  // Everything else
  const shopping = between(1, 2);
  for (let count = 0; count < shopping; count++) {
    const time = randomTime();
    const note = pick(["New shoes", "Amazon order", "Shirts", "Kitchen things", "Headphones"]);
    add(between(1, lastDay), time.hour, time.minute, EXPENSE, categoryIds.Shopping, rupees(700, 4800), note);
  }
  if (random() < 0.7) {
    const time = randomTime();
    const note = pick(["Pharmacy", "Doctor visit", "Gym membership", "Blood test"]);
    add(between(1, lastDay), time.hour, time.minute, EXPENSE, categoryIds.Health, rupees(300, 1800), note);
  }
  const outings = between(1, 2);
  for (let count = 0; count < outings; count++) {
    const note = pick(["Movie tickets", "Bowling", "Concert", "Board game cafe"]);
    add(between(1, lastDay), between(16, 22), between(0, 11) * 5, EXPENSE, categoryIds.Entertainment, rupees(300, 1500), note);
  }

  // Side income some months
  if (random() < 0.5) {
    const note = pick(["Freelance logo work", "Website fix for a client", "Tutoring"]);
    add(between(10, lastDay), 16, 0, INCOME, categoryIds.Freelance, rupees(4000, 15000), note);
  }

  // Money between friends: lend, and usually get it back later in the month
  const friend = pick(["Ravi", "Priya", "Karthik", "Meena"]);
  const lent = between(5, 30) * 100;
  const lentDay = between(3, 18);
  add(lentDay, 21, 0, EXPENSE, OWED_TO_ME, String(lent), "Lent to " + friend);
  if (random() < 0.7) {
    add(lentDay + between(4, 10), 18, 30, INCOME, OWED_TO_ME, String(lent), friend + " paid back");
  }

  // And sometimes borrow
  if (random() < 0.4) {
    const lender = pick(["Mom", "Arjun", "Sneha"]);
    const borrowed = between(10, 50) * 100;
    const borrowedDay = between(5, 15);
    add(borrowedDay, 12, 0, INCOME, I_OWE, String(borrowed), "Borrowed from " + lender);
    if (random() < 0.6) {
      add(borrowedDay + between(5, 12), 20, 0, EXPENSE, I_OWE, String(borrowed), "Paid back " + lender);
    }
  }

  return plan;
}

// ---------- Run ----------

async function main() {
  console.log("Using " + API_URL);

  await call("POST", "/users/", ACCOUNT);
  const login = await call("POST", "/users/login", { username: ACCOUNT.email, password: ACCOUNT.password }, true);
  token = login.access_token;
  console.log("Created account " + ACCOUNT.username);

  const names = [
    "Salary", "Freelance", "Rent", "Groceries", "Transport", "Fuel", "Food delivery",
    "Eating out", "Utilities", "Subscriptions", "Shopping", "Health", "Entertainment",
  ];
  const categoryIds = {};
  for (const name of names) {
    const category = await call("POST", "/categories/", { name: name });
    categoryIds[name] = category.id;
  }
  console.log("Created " + names.length + " categories");

  const now = nowInIndia();
  const nowStamp = stamp(now.year, now.month, now.day, now.hour, now.minute);

  let year = FIRST_MONTH.year;
  let month = FIRST_MONTH.month;
  let created = 0;

  while (stamp(year, month, 1, 0, 0) <= nowStamp) {
    for (const entry of planMonth(year, month, categoryIds)) {
      // Never record something in the future
      if (stamp(entry.year, entry.month, entry.day, entry.hour, entry.minute) > nowStamp) {
        continue;
      }
      await call("POST", "/transactions/", {
        amount: entry.amount,
        transaction_type: entry.type,
        category: entry.category,
        note: entry.note,
        transaction_date_time: dateTime(entry.year, entry.month, entry.day, entry.hour, entry.minute),
      });
      created = created + 1;
    }

    month = month + 1;
    if (month > 12) {
      month = 1;
      year = year + 1;
    }
  }

  console.log("Created " + created + " transactions, June 2026 to today");
}

main().catch(function (error) {
  console.error(error.message);
  process.exit(1);
});
