# KidQuest - Concept & Lifecycle Guide

## The Idea

KidQuest turns daily chores into an adventure. Instead of nagging kids to brush their teeth or tidy their room, parents assign duties that earn coins. Kids complete them, parents approve, and coins unlock real-world rewards. The whole thing is wrapped in a game world the kids actually want to open.

There are two themed experiences — one styled like Minecraft, one like a fairy-tale palace — so each child gets a world that speaks to them.

---

## Who Uses It

There are three roles:

**The Parent** creates the family account, sets up duties and rewards, approves completed tasks, and manages everything through a dashboard. They are the game master.

**The Kids** log in to their own themed world, see their daily tasks, mark them as done, and spend their earned coins on rewards. They are the players.

**The Admin** (you, the app owner) approves new family registrations. The admin signs in at `/admin` with a username and password set in the server's `.env` file (`ADMIN_USERNAME` and `ADMIN_PASSWORD`). There is no separate admin account in the database.

---

## How a Family Gets Started

### 1. Registration

A parent visits the app and creates an account with their email, password, and family name. During registration, they set up their children — each child gets a name, an avatar emoji, and a theme choice (Minecraft or Palace).

By default the account starts in a "waiting for approval" state. The admin reviews it at `/admin` and approves the family. Until then, the parent sees a waiting screen.

If the server is set to `AUTO_APPROVE=true` (used for the thesis version), every new family is approved immediately and skips this step. Set it back to `false` to require admin approval again.

### 2. First Login

Once approved, the parent logs in and lands on the home screen. From here they can:
- Tap a child's card to see their themed world
- Tap the parent icon to enter the dashboard (protected by a 4-digit PIN, default: 1234)

### 3. Setting Up the Game

The app seeds some default duties and rewards on registration, but the parent will want to customize:

**Duties** are the tasks kids do daily. Each one has:
- A name ("Make your bed", "Read for 20 minutes")
- An emoji icon
- A coin value (how much it's worth)
- A category (morning, afternoon, or evening)
- A recurring flag (auto-assigned every day)

**Rewards** are what kids can buy with coins. Each one has:
- A name ("30 min screen time", "Ice cream trip")
- An emoji icon
- A cost in coins
- A category (screen time, treat, activity, or big reward)

The parent can add, edit, or remove duties and rewards at any time. Changes take effect immediately — if a new duty is added mid-day, it appears in the kids' task list right away.

### 4. Child Accounts (Optional)

By default, kids access their world through the parent's home screen — just tap their card. But parents can also set up individual login credentials (username + password) for each child, so they can log in on their own device.

---

## The Daily Cycle

This is the core loop that repeats every day:

### Morning: Tasks Appear

When a child opens their page for the first time each day, all recurring duties are automatically assigned. The tasks are organized by time of day:
- Morning tasks (make bed, brush teeth, eat breakfast)
- Afternoon tasks (tidy toys, homework, help with dishes)
- Evening tasks (read, pack bag for tomorrow)

### During the Day: Kids Complete Tasks

The child sees their task list in their themed world. Each task shows its name, emoji, coin value, and a button to mark it done. When they tap it, the task moves to "waiting for approval" — it's not instant gratification; the parent has to verify.

### Parent Reviews

The parent opens their dashboard and sees the Approvals tab. Each pending task shows which child did what, and the parent can:
- **Approve** — the child earns the coins
- **Reject** — the task goes back to pending (maybe they didn't actually do it)

### Coins Accumulate

Every approved task adds coins to the child's balance. The parent can also manually adjust coins:
- **Add coins** for good behavior not covered by a duty ("You were so kind to your sister" → +5 coins)
- **Deduct coins** as a consequence ("You broke the rule about screen time" → -5 coins)
- **Set coins** to an exact number if something went wrong and needs correcting

Kindness (Freundlichkeit) quests also award **hearts**, a second currency shown as its own badge in the header next to the coins. Playrules can add or deduct hearts instead of coins. Heart changes do not count toward coins earned.

### Kids Spend Coins

In their themed shop, kids browse available rewards and can redeem any they can afford. The coins are deducted immediately. The parent sees the redeemed reward in their "Purchased" tab and gives the child what they earned (the actual screen time, treat, or outing).

### Next Day: Repeat

The next morning, recurring duties are assigned fresh. The cycle continues.

---

## The Themed Worlds

### Craft Quest: Adventure Map (Minecraft Theme)

The boy's world looks like a pixel-art Minecraft adventure. The interface uses blocky fonts, green/brown earth tones, and chunky 3D buttons.

The centerpiece is a **biome map** — a winding trail through six environments:
1. Forest (starting area)
2. Cave
3. Desert
4. Ocean
5. Nether
6. The End

A pixel Steve character stands at the child's current position on the trail. As they earn more total coins, they advance through the biomes — unlocking new territory and making visible progress on the map.

The three tabs are:
- **Quests** — today's task list
- **Map** — the adventure trail showing progression
- **Shop** — rewards to buy with coins

### Sky Kingdom: Star Palace (Palace Theme)

The girl's world is a dreamy cloud castle with soft pinks, purples, glowing borders, and glass-blur effects.

The centerpiece is a **palace tower** — six rooms stacked vertically:
1. Crystal Tower (ground floor)
2. Royal Garden
3. Enchanted Library
4. Melody Hall
5. Throne Room
6. Star Observatory (top floor)

A princess character appears at the current floor. As total coins grow, she climbs higher through the palace — unlocking new rooms above.

The three tabs are:
- **Duties** — today's task list
- **Palace** — the tower showing progression
- **Rewards** — rewards to buy with coins

### How Progression Works

Both themes use the same milestones based on **coins earned this month**. The map starts again each month, and past months appear as trophies in a strip below the map. The thresholds are:

| Total Earned | Minecraft Biome | Palace Room |
|---|---|---|
| 0 | Forest | Crystal Tower |
| 30 | Cave | Royal Garden |
| 80 | Desert | Enchanted Library |
| 150 | Ocean | Melody Hall |
| 250 | Nether | Throne Room |
| 400 | The End | Star Observatory |

This means a child who has earned 200 coins this month stands at the Ocean/Melody Hall level for the rest of that month. Spending coins never lowers the position on the map.

---

## The Parent Dashboard

Protected by a 4-digit PIN (changeable), the dashboard has these sections:

### Approvals
Pending tasks waiting for the parent's thumbs up or down. Shows the child's name, task name, and when they completed it.

### Duties
Add, edit, or delete duties. Each duty can be toggled as recurring or one-time. Changes sync to kids' task lists immediately.

### Rewards
Add, edit, or delete rewards. Set the cost in coins. Organize by category.

### Purchased
Rewards that kids have redeemed. The parent checks these off as "given" once the child receives the actual reward.

### Coins
Quick adjustments per child. Three modes:
- **Good Deed** (+coins with a reason)
- **Penalty** (-coins with a reason)
- **Set** (type an exact number)

### Activity
A chronological log of everything that happened — tasks submitted, approved, rejected, coins added/deducted, rewards redeemed, duties created. Useful for resolving "but I DID do it!" disputes.

### Kids
Manage child accounts — add new children, update names/themes/avatars, and set up individual login credentials (username + password) so kids can log in independently.

---

## Language Support

The app supports English and Arabic. A toggle on the home screen switches between them. Arabic mode flips the entire interface to right-to-left. The choice is saved so it persists across sessions.

---

## The Big Picture

The psychology behind KidQuest is simple:

1. **Visibility** — Kids see exactly what's expected and what they'll earn. No ambiguity.
2. **Ownership** — They choose when to spend coins and what to save for. It teaches budgeting.
3. **Consistency** — The daily cycle creates routine. The app doesn't forget or get tired.
4. **Fairness** — Everything is logged. Approvals require parent verification. Coins can be corrected.
5. **Fun** — It's not a chore chart on the fridge. It's a game world they want to check.

The goal isn't to bribe kids into compliance — it's to make the invisible work of growing up visible, trackable, and rewarding.
