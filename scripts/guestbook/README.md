# The museum's guest book

Visitors sign the guest book on the lectern in the Museum of Emergence. The site itself is static pages, so the
signatures are kept in a Google Sheet that you own. `Code.gs` is the small script inside that sheet that takes a
signature in and hands the approved ones out. It costs nothing and needs no other account.

Until the address below is filled in, the museum shows no "Guest book" button and the lectern is only furniture.

## Set it up once

1. Make a new, empty Google Sheet. Call it what you like.
2. In the sheet, open **Extensions › Apps Script**. Replace what is there with the whole of `Code.gs`, and save.
3. Choose `setUp` in the list of functions at the top and press **Run**. Google asks for three permissions: to change
   this one sheet, to send you mail, and to know your address so the mail reaches you. It warns that the app is not
   verified, because you wrote it and nobody else has reviewed it.
4. Press **Deploy › New deployment**, choose the type **Web app**, set *Execute as* to **Me** and *Who has access* to
   **Anyone**, and deploy. Copy the web app's address, which ends in `/exec`.
   The script reads the sheet it belongs to and asks for no other. Opening it by number instead would need permission for
   every sheet you own.
5. Open that address in a browser. It should show `{"entries":[]}`. Anything else means that the script cannot reach the
   sheet: check that you opened Apps Script from inside the sheet (step 2), because a script made on its own has no sheet.
6. In `emergence.qmd`, put the address into `data-guest-book=""` on the museum's `<dialog>`, then render the site.
   Sign the book once yourself and check that the row arrives.

The address is public, and that is fine: it can only add a signature that passes the rules, or list the approved ones.

## Look after it

- Each signature is a row. **Tick Show** to let visitors see it, usually within a minute. Untick it, or delete the row,
  to take it out again. A row without a box works too: type `TRUE` under Show. A book that is open on someone's
  screen looks again every minute, so it follows within about two. If it cannot reach the script, it keeps what it had
  until the page itself is closed or reloaded.
- **Rooms** holds the visitor's stamp: the rooms they walked into before signing, such as `aquarium garden`. The museum
  draws a small mark for each. Empty it to take the stamp away; a word that is not a room is ignored.
  Someone who signs again within ten minutes in the same words keeps one signature, with the marks of both.
- A visitor sees their own signature at once, marked as unread, from a copy in their browser. The copy goes the next
  time they open the book after you show the signature, or after 30 days. Deleting the
  row does not reach that copy; nobody on another device or browser can see it.
- The same name and message within ten minutes count as one press of the button, so they make one row.
- To close the book, empty `data-guest-book`, render the site, and stop the script as well: **Deploy › Manage
  deployments › Archive**. The address would go on answering otherwise.
- You get one short email an hour at most when someone signs. Set `NOTIFY` to `false` to stop that.
- After changing the script, use **Deploy › Manage deployments › Edit › New version**. The address stays the same.
  A sheet from before the stamp gets its **Rooms** heading when you run `setUp` once more.

## What it accepts

A name of up to 40 characters and a message of up to 140, both plain text. Links, email addresses, phone numbers,
markup and a list of unkind words are refused with a reason the visitor can act on. The stamp can only name rooms that
the museum has. The rules are checked twice, in the
page (`assets/emergence/guestbook-rules.js`) and in the sheet's script, because a page can be got round. The two copies
must stay the same, and `tests/node/guestbook.test.cjs` compares them. No list of words catches everything, which is
why nothing is shown before you have ticked it.

The book takes 30 signatures an hour. Someone set on mischief could fill that hour and keep others from signing, but
could not get anything shown.

`node tests/node/guestbook-store.cjs 8740` runs the same script on your own machine with a few made-up visitors, for
trying the museum with `data-guest-book="http://127.0.0.1:8740/"`.
