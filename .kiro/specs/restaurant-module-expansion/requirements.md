# Requirements Document

## Introduction

This document specifies the requirements for the Restaurant Module Expansion of the
Bloom Addis Hotel Management System. The existing system already provides basic menu
management, table management, QR code generation, digital guest-facing ordering, order
lifecycle management (new → paid), a restaurant dashboard with 7 KPI cards, and basic
reporting. This expansion adds seven major feature areas — Menu Enhancements, Outlet
Management, Table Enhancements, QR & Digital Menu Enhancements, Order Enhancements,
Room Service, and a Kitchen Display System (KDS) — without breaking any existing data,
APIs, or UI behaviour.

All new Django models must include database migrations. All new frontend pages must
follow the existing luxury hotel brand style: dark green sidebar (#0c1a0d → #122015
gradient), gold accent (#c9a84c), font-primary / font-tertiary typography, and the
existing RestaurantDashboard sidebar navigation pattern.

---

## Glossary

- **Bloom_Addis_HMS**: The Bloom Addis Hotel Management System as a whole.
- **Restaurant_Manager**: A staff user whose JWT role is `restaurant_manager`.
- **Guest**: An unauthenticated end-user who scans a QR code and uses the Digital Menu.
- **Outlet**: A distinct service point within the hotel (Restaurant, Bar, Café, Pool,
  Room Service, Banquet) that has its own tables, menu, pricing, and QR codes.
- **Named_Menu**: A named collection of categories assigned to one or more outlets and
  optionally scheduled to specific time windows (e.g. "Breakfast Menu 06:00–10:00").
- **Variant**: A size or portion option for a single MenuItem (e.g. Small / Medium /
  Large) each carrying its own price.
- **Modifier_Group**: A named set of add-on choices attached to a MenuItem (e.g.
  "Extras" with "Add egg +15 ETB", "No onions"). Each group has a minimum and maximum
  number of selections and a required / optional flag.
- **Modifier**: One selectable option within a Modifier_Group with an optional price
  delta.
- **Combo**: A bundle that groups two or more MenuItems or Variants sold at a single
  combined price (e.g. "Family Combo").
- **Price_Rule**: A record that overrides the base price of a MenuItem for a specific
  outlet, time window, or happy-hour period.
- **Promotion**: A discount record (percentage off, fixed amount off, or BOGO) with a
  validity period and an optional redemption code.
- **Floor_Plan**: A virtual canvas that stores each table's X/Y position, shape, and
  dimensions for visual display.
- **Table_Reservation**: A future booking of one or more tables for a named guest at a
  specific date and time.
- **Combined_Table**: A virtual entity that links two or more physical tables into a
  single booking unit.
- **KDS**: Kitchen Display System — a real-time display of in-progress order items for
  kitchen staff.
- **Kitchen_Station**: A named work area in the kitchen (e.g. Grill, Cold Station,
  Pastry, Bar) to which MenuItem categories are routed.
- **Order_Type**: The service channel of an order — one of `dine_in`, `takeaway`,
  `room_service`, `pool_service`, `banquet`.
- **Room_Order**: An order of type `room_service` linked to a hotel room number and
  optionally to a guest folio.
- **Guest_Folio**: The hotel billing record for a checked-in guest, managed by the
  booking system. The Restaurant module treats it as an external reference (room number
  + folio number) and does not own that data.
- **Delivery_Status**: The sub-status of a room-service order after it has been
  dispatched: `ordered`, `preparing`, `out_for_delivery`, `delivered`.
- **Tray_Collection**: A log entry recording when a room-service tray was collected
  after delivery.
- **Priority_Flag**: A flag that elevates an order's urgency on the KDS (e.g. VIP
  guest, manager override, excessive wait).
- **Allergen**: A substance that may cause allergic reactions, drawn from the system's
  master allergen list.
- **Dietary_Tag**: A label that describes a dietary property of a MenuItem (e.g.
  vegetarian, halal, gluten-free), drawn from the system's master dietary tag list.
- **Language_Code**: A two-letter ISO 639-1 code identifying a supported display
  language (EN = English, AM = Amharic).

---

## Requirements

---

### Requirement 1: Named Menu Management

**User Story:** As a Restaurant_Manager, I want to create named menus (e.g. "Breakfast
Menu", "Pool Menu") and assign them to outlets and time schedules, so that each service
point automatically shows the right menu at the right time.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create, update, and delete Named_Menus, each with a
   unique name, an optional description, and an active/inactive flag.

2. WHEN a Named_Menu is created or updated, THE System SHALL persist an ordered list
   of Category references that belong to that menu.

3. WHEN a Named_Menu is assigned to an Outlet, THE System SHALL store the outlet
   assignment so that the Digital Menu for that outlet displays only the categories
   in the Named_Menu.

4. WHEN a Named_Menu schedule is configured with a start time, end time, and one or
   more days-of-week, THE System SHALL activate that menu only within the specified
   time window on the specified days.

5. WHEN the current server time falls outside all scheduled time windows for an
   Outlet, THE System SHALL fall back to the Outlet's default Named_Menu.

6. IF two or more Named_Menu schedules for the same Outlet overlap in time on the
   same day, THEN THE System SHALL reject the conflicting schedule and return a
   validation error identifying the overlap.

7. THE Named_Menu API SHALL accept requests from Restaurant_Manager role only for
   write operations, and permit unauthenticated read for the active menu of an outlet.

---

### Requirement 2: Item Variants

**User Story:** As a Restaurant_Manager, I want to define size or portion variants per
menu item (e.g. Small / Medium / Large), each with its own price, so that guests can
choose the size they want.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create, update, and delete Variants for any existing
   MenuItem, where each Variant has a label (max 50 characters) and a non-negative
   decimal price.

2. WHEN a MenuItem has one or more active Variants, THE Digital_Menu SHALL display the
   Variant options to the Guest instead of the single base price.

3. WHEN a Guest selects a Variant, THE Order_System SHALL record the chosen Variant
   label and its price as a snapshot on the resulting OrderItem.

4. IF a MenuItem has no Variants, THEN THE Digital_Menu SHALL display the MenuItem's
   base price as the only price option.

5. THE System SHALL enforce that each Variant label within a single MenuItem is unique.

---

### Requirement 3: Modifier Groups and Add-ons

**User Story:** As a Restaurant_Manager, I want to attach customisable add-on groups to
menu items (e.g. "Extras: Add egg +15 ETB, No onions"), so that guests can personalise
their order.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create Modifier_Groups with a name, a required/optional
   flag, a minimum selection count (≥ 0), and a maximum selection count (≥ minimum).

2. THE Restaurant_Manager SHALL add, update, and remove Modifiers within a
   Modifier_Group, where each Modifier has a name (max 100 characters) and a price
   delta (positive, negative, or zero).

3. WHEN a Guest views a MenuItem with attached Modifier_Groups on the Digital_Menu,
   THE Digital_Menu SHALL display each group's name, its options, and price deltas.

4. WHEN a Guest submits an order, THE Order_System SHALL validate that the number of
   selected Modifiers per required Modifier_Group is between the group's minimum and
   maximum selection counts.

5. IF a required Modifier_Group receives fewer selections than its minimum count, THEN
   THE Order_System SHALL reject the order and return a validation error identifying
   the group.

6. WHEN an order containing Modifiers is created, THE Order_System SHALL record the
   selected Modifier names and price deltas as snapshots on the OrderItem so that
   historical orders remain accurate after future Modifier price changes.

7. THE Order_System SHALL calculate the OrderItem price as the base item price (or
   chosen Variant price) plus the sum of all selected Modifier price deltas, multiplied
   by quantity.

---

### Requirement 4: Allergen and Dietary Tag Master List

**User Story:** As a Restaurant_Manager, I want to manage a central master list of
allergens and dietary tags, so that I can maintain consistent labelling across all menu
items without free-text duplication.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create, rename, and delete Allergen entries in the
   master allergen list, where each entry has a unique name (max 80 characters) and an
   optional icon identifier.

2. THE Restaurant_Manager SHALL create, rename, and delete Dietary_Tag entries in the
   master dietary tag list, where each entry has a unique name (max 80 characters) and
   an optional icon identifier.

3. IF an Allergen or Dietary_Tag is referenced by one or more MenuItems, THEN THE
   System SHALL prevent deletion and return an error listing the affected item count.

4. WHEN a MenuItem's allergen or dietary information is retrieved via the API, THE
   System SHALL return structured objects referencing master-list entries rather than
   raw comma-separated strings, while maintaining the existing
   `allergens_list` / `dietary_tags_list` fields as backward-compatible aliases.

5. THE Digital_Menu SHALL display allergen icons and dietary tag icons sourced from
   the master list for each MenuItem.

---

### Requirement 5: Combos and Packages

**User Story:** As a Restaurant_Manager, I want to create combo meals that bundle
multiple items at a combined price (e.g. "Family Combo: 2 Doro Wat + 4 Coffees =
450 ETB"), so that I can offer attractive package deals to guests.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create, update, and delete Combos with a name, an
   optional description, an image, a fixed combined price, and an active/inactive flag.

2. WHEN a Combo is created or updated, THE System SHALL persist an ordered list of
   Combo component lines, each specifying a MenuItem (or Variant), a quantity, and an
   optional substitution flag.

3. WHEN a Guest selects a Combo on the Digital_Menu, THE Order_System SHALL add a
   single Combo OrderItem at the Combo price, with the component breakdown stored as
   sub-items on that OrderItem.

4. THE Digital_Menu SHALL display the Combo's combined price alongside the calculated
   sum of its individual component prices, allowing the Guest to see the saving.

5. IF any component MenuItem of a Combo is marked out-of-stock, THEN THE Digital_Menu
   SHALL visually mark the Combo as unavailable and prevent ordering.

---

### Requirement 6: Price Rules

**User Story:** As a Restaurant_Manager, I want to define outlet-specific prices and
time-based happy-hour discounts, so that the Pool Bar can charge different prices from
the Main Restaurant and happy-hour discounts apply automatically.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create Price_Rules that specify a MenuItem, an Outlet
   (optional — null means all outlets), a start time, an end time, days-of-week, a
   rule type (`outlet_override` or `happy_hour`), and a price or discount percentage.

2. WHEN the Digital_Menu or Order_System resolves the price for a MenuItem, THE
   Price_Rule_Engine SHALL apply the most specific matching Price_Rule: outlet-specific
   rules take precedence over general rules; if multiple rules match, the one with the
   lowest resolved price wins.

3. WHEN a Price_Rule is active, THE Digital_Menu SHALL display the rule price alongside
   the original base price as a strikethrough, and label it with the rule type
   (e.g. "Happy Hour").

4. IF a Price_Rule's start time is later than or equal to its end time (same day), THEN
   THE System SHALL reject the rule and return a validation error.

---

### Requirement 7: Promotions

**User Story:** As a Restaurant_Manager, I want to create discount codes, BOGO offers,
and percentage or fixed discounts with validity periods, so that I can run targeted
promotions for guests.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create Promotions with a name, a discount type
   (`percentage`, `fixed_amount`, or `bogo`), a discount value, an optional redemption
   code, a valid-from date, a valid-until date, and a maximum usage count (0 = unlimited).

2. WHEN a Guest or staff member applies a redemption code at checkout, THE Order_System
   SHALL validate the code against active Promotions and apply the corresponding
   discount to the order total.

3. IF a Promotion's valid-until date has passed, THEN THE Order_System SHALL reject the
   code and return a human-readable error.

4. IF a Promotion's maximum usage count has been reached, THEN THE Order_System SHALL
   reject the code and return a human-readable error.

5. WHEN a BOGO Promotion is applied, THE Order_System SHALL add one free unit of the
   qualifying item (the lowest-priced qualifying item in the order) with a zero price
   line.

6. THE Restaurant_Manager SHALL view the redemption count and total discount value
   granted per Promotion on the Promotions management page.

---

### Requirement 8: Outlet Management

**User Story:** As a Restaurant_Manager, I want to manage multiple service outlets
(Restaurant, Bar, Café, Pool, Room Service, Banquet), each with its own name, type,
operating hours, assigned tables, and assigned menu, so that each outlet operates
independently.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create, update, and deactivate Outlets with the
   following fields: name (max 100 characters), type (`restaurant` | `bar` | `cafe` |
   `pool` | `room_service` | `banquet`), capacity (seats), operating hours
   (open_time, close_time), is_active flag, and a description.

2. THE System SHALL enforce that each Outlet name is unique within the hotel.

3. WHEN an Outlet is created or updated, THE Restaurant_Manager SHALL assign a default
   Named_Menu to the Outlet, which the Digital_Menu displays outside scheduled windows.

4. WHEN a RestaurantTable is created or updated, THE Restaurant_Manager SHALL assign
   it to exactly one Outlet.

5. THE Restaurant_Dashboard SHALL display per-outlet revenue and order counts as part
   of the existing "Sales by Outlet" chart, populated from orders tagged with the
   corresponding outlet.

6. WHEN an Outlet is deactivated, THE System SHALL prevent new orders from being
   created for that outlet while preserving all historical order records.

7. THE Outlet API SHALL accept write requests from Restaurant_Manager role only, and
   permit unauthenticated read of active outlet names and types for the Digital_Menu.

---

### Requirement 9: Floor Plan

**User Story:** As a Restaurant_Manager, I want a visual drag-and-drop floor map
showing table positions, shapes, and real-time status colours, so that I can
understand seating layout at a glance.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL save each table's floor-plan position (X, Y as
   percentages of canvas width/height), shape (`round` | `square` | `rectangle`), and
   display dimensions (width, height in canvas units).

2. WHEN the Restaurant_Manager drags a table on the floor plan canvas, THE Floor_Plan
   Component SHALL update the table's X/Y position in real time and persist the new
   position on save.

3. THE Floor_Plan Component SHALL colour-code each table according to its current
   status: available = green (#22c55e), occupied = red (#ef4444), reserved = amber
   (#f59e0b).

4. WHEN the Restaurant_Manager hovers over a table on the floor plan, THE Floor_Plan
   Component SHALL display a tooltip showing table number, seats, current status,
   active order total (if occupied), and elapsed time since order start.

5. THE Floor_Plan Component SHALL render correctly on screens with a minimum width of
   768 pixels.

---

### Requirement 10: Table Status Board

**User Story:** As a Restaurant_Manager, I want a real-time status board listing all
tables with their current order information, elapsed time, and cover count, so that I
can manage the dining room efficiently.

#### Acceptance Criteria

1. THE Table_Status_Board SHALL display all tables as cards, each showing: table
   number, seats, outlet name, current status, number of covers (guests seated),
   current order total, and elapsed time since the order was placed.

2. WHEN a table's status changes (available / occupied / reserved), THE
   Table_Status_Board SHALL reflect the change within 30 seconds without requiring a
   full page reload.

3. THE Table_Status_Board SHALL allow the Restaurant_Manager to manually change a
   table's status between `available`, `occupied`, and `reserved` from the board view.

---

### Requirement 11: Table Reservations

**User Story:** As a Restaurant_Manager, I want to book tables for future date/times
with guest details and confirmation status, so that I can manage advance reservations
professionally.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create Table_Reservations with the following fields:
   table (one or more), reservation date, reservation time, party size (≥ 1), guest
   name, guest phone, special requests (text), and confirmation status.

2. THE Reservation_System SHALL enforce that a table cannot have two overlapping
   reservations with a status of `pending` or `confirmed`.

3. WHEN a reservation time arrives (within a 15-minute window), THE System SHALL
   automatically update the reservation status to `seated` if it was `confirmed`.

4. THE Restaurant_Manager SHALL update a reservation's status to one of `pending`,
   `confirmed`, `cancelled`, `seated`, or `no_show`.

5. IF a reservation is cancelled, THEN THE System SHALL free the associated table slot
   so it becomes available for new reservations.

6. THE System SHALL prevent creating a reservation with a party size greater than the
   combined seat count of the reserved tables.

7. WHEN a reservation's status is updated to `seated`, THE System SHALL automatically
   set the linked table's status to `occupied`.

---

### Requirement 12: Combined Tables

**User Story:** As a Restaurant_Manager, I want to merge multiple tables into one
booking unit for large parties, so that I can accommodate groups that exceed a single
table's capacity.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL select two or more tables with status `available` or
   `reserved` (for the same reservation) and mark them as combined into a
   Combined_Table entity.

2. WHEN tables are combined, THE System SHALL record the Combined_Table with the list
   of constituent table IDs and a combined seat count equal to the sum of the
   constituent tables' seats.

3. WHEN an order is placed against a Combined_Table, THE Order_System SHALL tag the
   order with the Combined_Table identifier and each constituent table number.

4. WHEN a Combined_Table is dissolved, THE System SHALL return each constituent table
   to its previous independent status.

5. THE Floor_Plan Component SHALL visually indicate combined tables with a shared
   border or grouping marker.

---

### Requirement 13: Move Table

**User Story:** As a Restaurant_Manager, I want to transfer an active order from one
table to another, so that I can re-seat guests without losing their order.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL initiate a table-move operation by selecting a source
   table with an active order and a target table with status `available`.

2. WHEN the move is confirmed, THE System SHALL reassign the order's table foreign key
   to the target table, update the source table's status to `available`, and update
   the target table's status to `occupied`.

3. THE System SHALL record the move as an audit event including source table, target
   table, order ID, and the Restaurant_Manager's user ID.

4. IF the target table has insufficient seats for the current order's cover count, THEN
   THE System SHALL display a warning but SHALL still permit the move if the
   Restaurant_Manager confirms.

---

### Requirement 14: QR Code Enhancements

**User Story:** As a Restaurant_Manager, I want to generate QR codes for hotel rooms
and pool zones in addition to restaurant tables, and assign QR codes to specific
outlets, so that guests in any area of the hotel can scan and order.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL generate QR codes for hotel room numbers (Room_QR)
   that encode the URL `/restaurant/room/{room_number}` and open a room-service menu
   on scan.

2. THE Restaurant_Manager SHALL generate QR codes for pool zones or lounger numbers
   (Pool_QR) that encode the URL `/restaurant/pool/{zone_identifier}` and open a
   pool-side menu on scan.

3. WHEN a QR code (table, room, or pool) is scanned, THE Digital_Menu SHALL display
   the Named_Menu assigned to the associated Outlet and active schedule for that time.

4. THE Restaurant_Manager SHALL assign or reassign any QR code to a different table
   or outlet without regenerating the underlying URL.

5. THE QR_Manager Page SHALL display all QR codes grouped by type (Table / Room /
   Pool) with their assigned outlet, and SHALL provide a download option for each
   branded printable QR card.

---

### Requirement 15: Multi-language Digital Menu

**User Story:** As a Restaurant_Manager, I want the digital guest-facing menu to
support both English and Amharic, so that local guests can browse in their preferred
language.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL provide an optional Amharic translation for each
   MenuItem's name and description fields.

2. WHEN a Guest selects the "AM" language toggle on the Digital_Menu, THE
   Digital_Menu SHALL display translated name and description fields for all
   MenuItems that have Amharic translations, and fall back to the English value for
   items without a translation.

3. THE Digital_Menu SHALL persist the Guest's language preference in browser local
   storage and restore it on subsequent visits.

4. THE Digital_Menu SHALL default to English when no language preference is stored.

---

### Requirement 16: Digital Menu Upsell and Session History

**User Story:** As a Restaurant_Manager, I want the digital menu to suggest upsell
items and show a guest's in-session order history, so that I can increase average order
value and improve guest experience.

#### Acceptance Criteria

1. WHEN a Guest adds an item to the cart, THE Digital_Menu SHALL display up to three
   suggested add-on or complementary MenuItems sourced from the same or related
   categories as the added item.

2. THE Digital_Menu SHALL maintain a session order history listing all orders the Guest
   has placed since first scanning the current QR code session, including item names,
   quantities, and totals.

3. THE Session_Order_History SHALL persist in browser session storage and SHALL be
   cleared when the browser tab is closed.

---

### Requirement 17: Extended Order Types

**User Story:** As a Restaurant_Manager, I want orders tagged with their service
channel — Dine-in, Takeaway, Room Service, Pool Service, or Banquet — each carrying
the relevant contextual data, so that staff know exactly where and how to serve each
order.

#### Acceptance Criteria

1. THE Order_System SHALL require each new order to specify an Order_Type of `dine_in`,
   `takeaway`, `room_service`, `pool_service`, or `banquet`.

2. WHEN an order of type `dine_in` is created, THE Order_System SHALL require a valid
   table identifier (table ID or Combined_Table ID) and record the cover count.

3. WHEN an order of type `takeaway` is created, THE Order_System SHALL require a
   customer name (max 100 characters) and a customer phone number.

4. WHEN an order of type `room_service` is created, THE Order_System SHALL require a
   room number, a guest name, and a requested delivery time (date-time).

5. WHEN an order of type `pool_service` is created, THE Order_System SHALL require a
   pool zone identifier or lounger number.

6. WHEN an order of type `banquet` is created, THE Order_System SHALL require an event
   name and a pax count (≥ 1).

7. THE System SHALL preserve full backward compatibility: existing orders without an
   Order_Type SHALL be treated as `dine_in` by default, and the existing
   table/customer_name fields SHALL remain valid and functional.

---

### Requirement 18: Real-time Incoming Order Alerts

**User Story:** As a Restaurant_Manager, I want a real-time alert panel for incoming
orders so that no new order goes unnoticed.

#### Acceptance Criteria

1. THE Order_Management_Page SHALL display an alert panel that shows newly received
   orders with status `new` in real time using polling at an interval of no more than
   10 seconds.

2. WHEN a new order arrives in the alert panel, THE System SHALL play an audible
   notification sound and visually highlight the new order entry.

3. WHEN the Restaurant_Manager acknowledges an alert, THE System SHALL move the order
   from the alert panel to the main order list and update its status to `pending`.

4. THE alert panel SHALL display the order type badge, table/room/zone identifier,
   total amount, and elapsed time since the order was placed.

---

### Requirement 19: Order History and Export

**User Story:** As a Restaurant_Manager, I want a searchable, filterable full order
history with export capability, so that I can audit past orders and generate reports.

#### Acceptance Criteria

1. THE Order_History_Page SHALL display all orders with the following filter controls:
   date range (from / to), Order_Type, status, outlet, and a free-text search on
   customer name or order ID.

2. WHEN filters are applied, THE Order_History_Page SHALL return matching orders within
   2 seconds for result sets of up to 10,000 orders.

3. THE Restaurant_Manager SHALL export the filtered order list to CSV format including
   fields: order ID, date, outlet, order type, table/room/zone, customer name, items
   summary, subtotal, tax, total, status, payment method.

4. THE Order_History_Page SHALL support pagination with a configurable page size of 20,
   50, or 100 rows.

---

### Requirement 20: Order Tracking Kanban Board

**User Story:** As a Restaurant_Manager, I want a staff-facing live Kanban board
showing all active orders progressing through New → Preparing → Ready → Served, so
that floor staff always know what is outstanding.

#### Acceptance Criteria

1. THE Order_Tracking_Board SHALL display active orders in four columns: New,
   Preparing, Ready, Served.

2. WHEN an order's status changes, THE Order_Tracking_Board SHALL move the order card
   to the correct column within 10 seconds without a full page reload.

3. THE Order_Tracking_Board SHALL display on each order card: order ID, order type
   badge, table/room/zone, items count, total amount, elapsed time since order
   creation, and a priority badge if the Priority_Flag is set.

4. THE Restaurant_Manager SHALL drag an order card from one column to the adjacent
   permitted column to advance its status, triggering the same status validation rules
   as the standard status update endpoint.

5. WHEN an order's elapsed time exceeds 30 minutes without reaching status `served`,
   THE Order_Tracking_Board SHALL highlight the order card in amber.

---

### Requirement 21: Room Service Orders

**User Story:** As a Restaurant_Manager, I want a dedicated room service management
view listing all active room orders with delivery tracking, so that I can ensure timely
and accurate in-room service.

#### Acceptance Criteria

1. THE Room_Service_Page SHALL display all orders with Order_Type `room_service` that
   have a Delivery_Status other than `delivered`, grouped by room number.

2. THE Room_Service_Page SHALL show for each room order: room number, guest name,
   folio number (if provided), items, total, requested delivery time, current
   Delivery_Status, and elapsed time since the order was placed.

3. THE Restaurant_Manager SHALL advance a room order's Delivery_Status through the
   sequence: `ordered` → `preparing` → `out_for_delivery` → `delivered`.

4. WHEN the Delivery_Status is set to `out_for_delivery`, THE System SHALL record a
   dispatch timestamp on the order.

5. WHEN the Delivery_Status is set to `delivered`, THE System SHALL record a delivery
   timestamp on the order.

6. THE Restaurant_Manager SHALL create a Tray_Collection log entry for a delivered
   room order, recording the collection date-time and the staff user who collected the
   tray.

---

### Requirement 22: Guest Folio Integration Point

**User Story:** As a Restaurant_Manager, I want to optionally charge room service
orders to a guest's hotel room bill (folio), so that guests can settle food charges at
checkout.

#### Acceptance Criteria

1. WHEN creating a room-service order, THE Order_System SHALL accept an optional
   folio_number field alongside the room_number and guest_name fields.

2. WHEN a folio_number is provided, THE Order_System SHALL mark the order's payment
   method as `room_charge` and store the folio_number as a non-editable snapshot on
   the order.

3. THE System SHALL treat the folio_number as an external reference string only; it
   SHALL NOT validate the folio against the booking system in this phase but SHALL
   expose it in the order detail API for future integration.

4. THE Room_Service_Page SHALL display a "Charge to Room" indicator on orders with a
   folio_number, and SHALL include folio details in the Room_Service_Report export.

---

### Requirement 23: Room Service Reports

**User Story:** As a Restaurant_Manager, I want dedicated room service reports covering
revenue, average delivery time, and popular items, so that I can assess and improve
room service performance.

#### Acceptance Criteria

1. THE Room_Service_Report SHALL display total revenue from room-service orders for a
   selectable date range (daily, weekly, monthly).

2. THE Room_Service_Report SHALL calculate and display the average delivery time in
   minutes, defined as the difference between order creation time and the delivery
   timestamp, for completed room-service orders in the selected period.

3. THE Room_Service_Report SHALL display the top 10 most-ordered items through the
   room-service channel for the selected period, sorted by quantity descending.

4. THE Restaurant_Manager SHALL export the room service report to CSV.

---

### Requirement 24: Kitchen Display System (KDS)

**User Story:** As a kitchen staff member, I want a real-time display showing incoming
order items routed to my station with elapsed time and special requests, so that I can
prepare dishes in the correct order and within acceptable prep times.

#### Acceptance Criteria

1. THE KDS_Display SHALL show all order items with status `preparing` or `new` that are
   routed to the current Kitchen_Station, each displaying: item name, quantity,
   modifiers/special requests, table/room/zone identifier, order type badge, and
   elapsed time since the order was placed.

2. THE KDS_Display SHALL refresh automatically at an interval of no more than 10
   seconds without requiring manual page reload.

3. WHEN the elapsed time for an order item exceeds the MenuItem's configured
   `prep_time` value, THE KDS_Display SHALL highlight the item in amber.

4. WHEN an order is flagged with Priority_Flag, THE KDS_Display SHALL display the item
   at the top of its station column with a red priority badge.

5. WHEN a kitchen staff member marks an item as ready on the KDS_Display, THE System
   SHALL update the item's station status to `ready` and, WHEN all items in an order
   are ready, SHALL automatically advance the order status to `ready`.

---

### Requirement 25: Kitchen Stations

**User Story:** As a Restaurant_Manager, I want to define kitchen stations and route
specific menu categories to them, so that each station only sees the items relevant to
its work area.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL create, update, and delete Kitchen_Stations with a name
   (max 100 characters), an optional description, an active/inactive flag, and a
   display colour for the KDS header.

2. THE Restaurant_Manager SHALL assign one or more menu Categories to a
   Kitchen_Station; each Category SHALL be assignable to at most one station at a time.

3. WHEN an order item's Category is assigned to a Kitchen_Station, THE Order_Routing
   Engine SHALL automatically route that item to the corresponding station at order
   creation.

4. WHEN an order item's Category is not assigned to any Kitchen_Station, THE
   Order_Routing Engine SHALL route the item to a default "General" station visible
   to all kitchen staff.

5. IF a Kitchen_Station is deleted, THEN THE System SHALL reassign all its Categories
   to the default "General" station and preserve all historical routing records.

---

### Requirement 26: Preparation Time Tracking and Alerts

**User Story:** As a kitchen supervisor, I want the system to track preparation times
per item and alert when orders exceed expected prep times, so that I can identify
bottlenecks before guests are kept waiting.

#### Acceptance Criteria

1. THE System SHALL record the timestamp when each order item's station status changes
   to `preparing` and the timestamp when it changes to `ready`.

2. WHEN the elapsed preparation time of an order item exceeds the MenuItem's
   `prep_time` by more than 5 minutes, THE KDS_Display SHALL highlight the item in
   red and THE Order_Tracking_Board SHALL reflect the overdue status on the order card.

3. THE Kitchen_Performance_Report SHALL display, for a selectable date range:
   average actual prep time per MenuItem, percentage of items completed within the
   expected prep_time, and per-station throughput (items completed per hour).

4. THE Restaurant_Manager SHALL export the Kitchen_Performance_Report to CSV.

---

### Requirement 27: Priority Orders

**User Story:** As a Restaurant_Manager, I want to flag specific orders as priority
(e.g. for a VIP guest or after an excessive wait), so that kitchen staff know to
prepare them first.

#### Acceptance Criteria

1. THE Restaurant_Manager SHALL set or clear the Priority_Flag on any active order from
   the Order_Tracking_Board or the Order_Management_Page.

2. WHEN an order's Priority_Flag is set, THE KDS_Display SHALL move all its items to
   the top of the relevant station queue within 10 seconds.

3. WHEN an order's Priority_Flag is set, THE Order_Tracking_Board SHALL display a red
   priority badge on the order card.

4. THE System SHALL log each Priority_Flag change with the timestamp, the setting user,
   and an optional reason string (max 200 characters).

---

### Requirement 28: Backward Compatibility

**User Story:** As a system administrator, I want all existing menu items, tables,
orders, and API endpoints to continue functioning after the expansion, so that no
current workflows are disrupted.

#### Acceptance Criteria

1. THE System SHALL preserve all existing API endpoint URLs under
   `/api/v1/restaurant/` with their current request and response shapes.

2. WHEN a new field is added to an existing model, THE System SHALL provide a sensible
   default value so that existing records remain valid without data migration changes
   by the operator.

3. THE System SHALL include Django database migrations for every new or modified model,
   and the migration chain SHALL be applicable without data loss on an existing
   database containing production data.

4. THE Restaurant_Dashboard existing 7 KPI cards and "Sales by Outlet" chart SHALL
   continue to function with the same data contract after the new models are
   introduced.

5. THE Digital_Menu public endpoints SHALL remain accessible without authentication,
   maintaining the existing QR-scan → browse → order flow for dine-in guests.

---
