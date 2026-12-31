// The papers on the review desk. All six are written for this site and show the shape of a kind of document; none is a real
// record, and every name in them is made up. The first three are the samples of the case study
// (projects/digital-mailroom.qmd). kind is the number of its kind on the wall (mailroom.js). doubt is what might make a
// reader unsure of it, and tell is what settles it.
export const cases = [
  { head:"EXPLANATION OF BENEFITS", kind:3, title:"A statement about a hospital visit",
    text:`EXPLANATION OF BENEFITS - OUTPATIENT
Claim ID: 0000-EXAMPLE
Beneficiary: SYN-00417 (synthetic)
Service dates: 03/02/2009 - 03/02/2009
Provider type: Outpatient facility
Diagnosis codes: 4019, 25000
Billed amount: 312.00
Medicare payment: 214.40
Beneficiary responsibility: 44.00
Remark: Deductible applied.`,
    doubt:"It reads like a letter to a patient, but nobody signs it.",
    tell:"A claim number, a date of service, and what was billed and paid." },
  { head:"EXHIBIT 3.2", kind:4, title:"Rules for a company",
    text:`EXHIBIT 3.2
BYLAWS OF EXAMPLE HOLDINGS, INC.
(a Delaware corporation)

ARTICLE I - OFFICES
Section 1.1. Registered Office. The
registered office of the corporation in
the State of Delaware shall be located as
set forth in the certificate of
incorporation.
Section 1.2. Other Offices. The corporation
may also have offices at such other places
as the board of directors may from time to
time determine.`,
    doubt:"It has numbered sections, as a contract has.",
    tell:"Nobody agrees to anything here. A company sets rules for itself, which makes it a corporate record." },
  { head:"EXHIBIT 10.4", kind:0, title:"Two companies and some software",
    text:`EXHIBIT 10.4
SOFTWARE LICENSE AGREEMENT

This Software License Agreement (the
"Agreement") is entered into as of [DATE]
by and between Example Software Corp.
("Licensor") and Sample Retail LLC
("Licensee").

1. Grant of License. Licensor grants
Licensee a non-exclusive, non-transferable
license to use the Software during the
Term.`,
    doubt:"It came in the same filing as the bylaws, under the same sort of heading.",
    tell:"Two parties, and what each one grants the other: a contract." },
  { head:"NOTE TO THE FACILITIES TEAM", kind:1, title:"A note about a move",
    text:`NOTE TO THE FACILITIES TEAM
From: Sam Sample
To: Facilities
Subject: Friday's move

Hi all,

The movers come at eight on Friday. Please
label your boxes tonight. The lease for the
new floor is attached, signed by both
sides, so we are free to go in.

Thanks,
Sam`,
    doubt:"It talks about a signed lease, which is a contract.",
    tell:"It is addressed from one person to others. The lease came with it, but this page is the letter." },
  { head:"AGREEMENT AND PLAN OF MERGER", kind:2, title:"One company takes in another",
    text:`AGREEMENT AND PLAN OF MERGER
among Example Holdings, Inc.,
Example Merger Sub, Inc.
and Sample Widgets Corp.

1.1 The Merger. At the Effective Time,
Merger Sub shall be merged with and into
the Company, and the Company shall continue
as the surviving corporation.

2.1 Each share of Company common stock
shall be converted into the right to
receive the Merger Consideration.`,
    doubt:"It is an agreement, so it could be filed under contracts.",
    tell:"One company is merged into another and its shares are exchanged. Merger agreements have a shelf of their own." },
  { head:"RE: CLAIM 0001-EXAMPLE", kind:1, title:"A letter about a claim",
    text:`RE: CLAIM 0001-EXAMPLE
Dear Ms. Placeholder,

Thank you for your call on Monday. You
asked when the garage would be paid.

We have what we need from them and expect
to write to you again next week. You do not
have to send anything more.

Yours sincerely,
Alex Example
Claims Department`,
    doubt:"It has a claim number at the top and comes from a claims department.",
    tell:"Look at what the page does. It answers somebody, and claims nothing. This is the sort of paper a person is asked about." }
];
