# Business Test Case Template

## Test Case ID

TC_CLIENT_001

---

## Scenario

Add new client successfully

---

## Preconditions

User has permission to create client.

---

## Test Data

- First Name: John
- Last Name: Smith
- Email: john.smith@test.com
- Mobile: 0123456789

---

## Steps

### Step 1
Open Add Client dialog.

**Expected Result:**  
Add Client dialog is displayed.

### Step 2
Fill in the required client information using the provided test data.

**Expected Result:**  
First Name, Last Name, Email, and Mobile fields contain the provided values.

### Step 3
Click Save.

**Expected Result:**  
Client is created successfully, a success notification is displayed, the dialog is closed, and the new client appears in Client List.