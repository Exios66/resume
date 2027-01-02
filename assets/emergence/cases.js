// The papers on the review desk. All six are written for this site and show the shape of a kind of document; none is a real
// record, and every name in them is made up. The first three are of the same kinds as the samples of the case study
// (projects/digital-mailroom.qmd), and the first is the claim it shows. kind is the number of its kind on the wall
// (mailroom.js). doubt is what might make a reader unsure of it, and tell is what settles it.
// A paper has who it is from, or the exhibit it was filed as, its heading, and what is on it, part by part: fields (a name and
// what it says), a table, a heading, a clause with its number, a quotation, a paragraph, and who signs. The desk sets them as
// a page (review.js), and so does the sheet that lies on it in the room (mailpieces.js).
export const cases = [
  { kind:3, title:"A statement about a hospital visit", from:["Example Benefits Office","Outpatient claims"], head:"Explanation of benefits",
    body:[
      { fields:[["Claim number","0000-EXAMPLE"],["Patient","SYN-00417 (synthetic)"],["Date of service","March 2, 2009"],["Diagnosis codes","4019, 25000"]] },
      { table:{ columns:["Service","Billed","Allowed"], rows:[["Clinic visit","$180.00","$150.00"],["Blood tests","$92.00","$74.00"],["Heart tracing","$40.00","$34.40"]], total:["Total","$312.00","$258.40"] } },
      { fields:[["Medicare paid","$214.40"],["Your deductible","$44.00"]] },
      { text:"This is not a bill. The clinic will send you one for your part." }
    ],
    doubt:"It was mailed to the patient, calls them “you” and says that it is not a bill. Is it a letter?",
    tell:"It sets out what was billed, allowed and paid for one visit. That is the record of a settled claim, whoever it was mailed to." },
  { kind:4, title:"Rules for a company", filed:"Exhibit 3.2", head:"Bylaws of Example Holdings, Inc.", under:"A Delaware corporation",
    body:[
      { heading:"Article I. Stockholders" },
      { clause:"1.1", name:"Annual meeting.", text:"The stockholders shall meet on the second Tuesday of May each year to elect the directors." },
      { clause:"1.2", name:"Quorum.", text:"The holders of a majority of the shares entitled to vote, in person or by proxy, shall be a quorum." },
      { heading:"Article II. Directors" },
      { clause:"2.1", name:"Number.", text:"The board shall have seven directors. Each shall serve until the next annual meeting." },
      { clause:"2.2", name:"Officers.", text:"The board shall appoint a president, a treasurer and a secretary." },
      { text:"Adopted by the board of directors on March 4, 2014." }
    ],
    doubt:"It has numbered clauses and says “shall” in every one of them, as a contract does.",
    tell:"Nobody is on the other side of it. The company sets rules for its own meetings and directors, so it belongs with its corporate records." },
  { kind:0, title:"Two companies and some software", filed:"Exhibit 10.4", head:"Software License Agreement",
    body:[
      { text:"This Agreement is made on May 1, 2014 between Example Software Corp. (“Licensor”) and Sample Retail LLC (“Licensee”)." },
      { clause:"1.", name:"Grant.", text:"Licensor grants Licensee a non-exclusive, non-transferable license to use the Software in its stores during the Term." },
      { clause:"2.", name:"Fees.", text:"Licensee shall pay $18,000 a year, within 30 days of each invoice." },
      { clause:"3.", name:"Term.", text:"The Term is three years. Either party may end it on 90 days’ written notice." },
      { signed:[["Dana Sample","Example Software Corp."],["Lee Placeholder","Sample Retail LLC"]] }
    ],
    doubt:"A company filed it under an exhibit number, as it did its bylaws.",
    tell:"Two parties each promise something: one lends its software, the other pays for it, and both sign. That makes it a contract." },
  { kind:1, title:"A note about a move", from:["Sam Sample","Facilities"], head:"Friday’s move",
    body:[
      { fields:[["To","facilities@example.com"],["Sent","Wednesday, June 1, 2016, 4:12 PM"],["Attached","lease-7th-floor-signed.pdf"]] },
      { text:"Hi all," },
      { text:"The lease for the seventh floor is attached, signed by both sides. This is the part that matters on Friday:" },
      { quote:"4.2 Tenant shall have access to the Premises from 8:00 a.m. on June 3, 2016." },
      { text:"So the movers come at eight. Please label your boxes by tomorrow night, and leave your old keys with me." },
      { text:"Thanks, Sam" }
    ],
    doubt:"It quotes a clause of a lease, and the signed lease came with it.",
    tell:"Sam tells colleagues what to do before Friday. The lease is a contract, but it is in the attachment. This page is an email." },
  { kind:2, title:"One company takes in another", filed:"Exhibit 2.1", head:"Agreement and Plan of Merger",
    body:[
      { text:"Made on August 8, 2014 among Example Holdings, Inc. (“Parent”), Example Merger Sub, Inc. (“Merger Sub”) and Sample Widgets Corp. (the “Company”)." },
      { clause:"1.1", name:"The merger.", text:"At the Effective Time, Merger Sub shall merge with and into the Company, which shall survive as a wholly owned subsidiary of Parent." },
      { clause:"2.1", name:"Shares.", text:"Each share of Company common stock shall be converted into the right to receive $14.50 in cash." },
      { clause:"5.3", name:"Vote.", text:"The Company shall call a meeting of its stockholders to adopt this Agreement." },
      { signed:[["Robin Example","Example Holdings, Inc."],["Kim Sample","Sample Widgets Corp."]] }
    ],
    doubt:"It is an agreement with parties, clauses and signatures, so it could be filed under contracts.",
    tell:"It ends with one company owning the other, and the old shares turned into cash. The mailroom keeps merger agreements apart from other contracts." },
  { kind:1, title:"A letter about a claim", from:["Example Mutual Insurance","Claims Department"], head:"Your claim 0001-EXAMPLE",
    body:[
      { text:"October 16, 2019" },
      { text:"Dear Ms. Placeholder," },
      { text:"Thank you for calling on Monday. You asked when the garage will be paid for the work on your car." },
      { text:"We approved its invoice for $1,240.00 today, and the money should arrive within ten working days. You still owe the garage your $250.00 deductible." },
      { text:"You do not have to send us anything more. If the garage calls you before then, please give it the claim number above." },
      { signed:[["Alex Example","Claims Department"]] }
    ],
    doubt:"It comes from a claims department, with a claim number and the amount of an invoice.",
    tell:"Somebody asked a question on Monday, and this answers it. The claim has a file of its own. This is a letter about it." }
];
