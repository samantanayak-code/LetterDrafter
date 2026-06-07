/**
 * fidicClauses.js — FIDIC Yellow Book 1999 (Conditions of Contract for Plant
 * and Design-Build) — clause map for retrieval.
 *
 * IMPORTANT — COPYRIGHT:
 *   This file ships only the publicly-known clause numbering, official
 *   sub-clause TITLES, and short factual SUMMARIES describing what each
 *   sub-clause governs (these are general legal-knowledge descriptions, not
 *   the verbatim contract text).
 *
 *   The verbatim text of FIDIC YB 1999 is copyright FIDIC. To massively
 *   improve drafting quality you should paste your licensed verbatim text
 *   into the per-clause `verbatim` field via the rag-index.html page. That
 *   data is stored ONLY in your browser's localStorage — never uploaded.
 *
 * Field model:
 *   id       — canonical clause number, e.g. "8.4"
 *   title    — official sub-clause title
 *   summary  — short factual description of what it governs
 *   keywords — extra terms to help text-similarity matching
 *   verbatim — empty by default; you can paste your licensed text via the
 *              indexer page to dramatically improve draft quality.
 */

const FIDIC_YB_1999_CLAUSES = [
  // Clause 1 — General Provisions
  { id: "1.1",  title: "Definitions", summary: "Defines the terms used throughout the Conditions of Contract.", keywords: ["definitions","terms","interpretation"] },
  { id: "1.2",  title: "Interpretation", summary: "Rules of interpretation: singular/plural, headings, words importing persons.", keywords: ["interpretation","construction"] },
  { id: "1.3",  title: "Communications", summary: "Requires notices, approvals, certificates, consents and determinations to be in writing and not unreasonably withheld.", keywords: ["communications","notices","writing","approvals"] },
  { id: "1.4",  title: "Law and Language", summary: "Governing law and ruling language of the Contract.", keywords: ["law","language","governing law","ruling language"] },
  { id: "1.5",  title: "Priority of Documents", summary: "Order of precedence between the contract documents in case of ambiguity or discrepancy.", keywords: ["priority","precedence","order of documents","ambiguity"] },
  { id: "1.6",  title: "Contract Agreement", summary: "Execution of the formal Contract Agreement by both parties.", keywords: ["contract agreement","execution"] },
  { id: "1.7",  title: "Assignment", summary: "Restricts assignment of the Contract or any part of it without consent.", keywords: ["assignment","transfer"] },
  { id: "1.8",  title: "Care and Supply of Documents", summary: "Custody of contract documents and supply of further copies.", keywords: ["custody","documents","copies"] },
  { id: "1.9",  title: "Errors in the Employer's Requirements", summary: "Contractor's entitlement to time and cost on discovery of errors in Employer's Requirements that an experienced contractor would not have discovered.", keywords: ["errors","employer's requirements","entitlement","experienced contractor"] },
  { id: "1.10", title: "Employer's Use of Contractor's Documents", summary: "Licence granted to the Employer to use Contractor's Documents.", keywords: ["use","contractor's documents","licence","intellectual property"] },
  { id: "1.11", title: "Contractor's Use of Employer's Documents", summary: "Use restrictions on Employer's Documents and information.", keywords: ["use","employer's documents","confidentiality"] },
  { id: "1.12", title: "Confidential Details", summary: "Obligation to keep certain details confidential.", keywords: ["confidentiality","details"] },
  { id: "1.13", title: "Compliance with Laws", summary: "Both Parties to comply with applicable laws; allocation of permits and consents.", keywords: ["compliance","laws","permits","consents"] },
  { id: "1.14", title: "Joint and Several Liability", summary: "Joint and several liability of joint-venture members.", keywords: ["joint","several","liability","jv","joint venture"] },

  // Clause 2 — The Employer
  { id: "2.1", title: "Right of Access to the Site", summary: "Employer's obligation to give the Contractor right of access to and possession of the Site within the time stated; entitlement to time and cost for delays.", keywords: ["access","site","possession","entitlement"] },
  { id: "2.2", title: "Permits, Licences or Approvals", summary: "Employer to provide reasonable assistance to obtain permits, licences and approvals.", keywords: ["permits","licences","approvals","assistance"] },
  { id: "2.3", title: "Employer's Personnel", summary: "Employer to procure that its personnel and other contractors co-operate with the Contractor and comply with safety/environmental requirements.", keywords: ["employer's personnel","co-operation","other contractors"] },
  { id: "2.4", title: "Employer's Financial Arrangements", summary: "Contractor's right to request reasonable evidence of the Employer's financial arrangements to pay the Contract Price.", keywords: ["financial arrangements","evidence","payment ability"] },
  { id: "2.5", title: "Employer's Claims", summary: "Procedure for the Employer to make claims against the Contractor: notice as soon as practicable, particulars, and Engineer's determination.", keywords: ["employer's claims","notice","particulars","determination"] },

  // Clause 3 — The Engineer
  { id: "3.1", title: "Engineer's Duties and Authority", summary: "Engineer's duties and the limits of authority specified in the Particular Conditions; treated as acting for the Employer.", keywords: ["engineer","duties","authority"] },
  { id: "3.2", title: "Delegation by the Engineer", summary: "Engineer may delegate authority to assistants; revocation of delegations.", keywords: ["delegation","assistants"] },
  { id: "3.3", title: "Instructions of the Engineer", summary: "Engineer may issue instructions necessary for the execution of the Works; Contractor must comply; instructions constituting Variations governed by Clause 13.", keywords: ["instructions","engineer's instructions","compliance","variation"] },
  { id: "3.4", title: "Replacement of the Engineer", summary: "Procedure for replacing the Engineer and Contractor's right to object.", keywords: ["replacement","engineer"] },
  { id: "3.5", title: "Determinations", summary: "Where these Conditions provide that the Engineer shall proceed under this Sub-Clause to agree or determine any matter, the Engineer shall consult with each Party in an endeavour to reach agreement; if no agreement, make a fair determination in accordance with the Contract.", keywords: ["determination","fair","agree","engineer determination"] },

  // Clause 4 — The Contractor
  { id: "4.1",  title: "Contractor's General Obligations", summary: "Contractor to design, execute and complete the Works and remedy defects in accordance with the Contract; fitness for purpose obligation under Yellow Book.", keywords: ["general obligations","design","execute","fitness for purpose"] },
  { id: "4.2",  title: "Performance Security", summary: "Contractor to provide the Performance Security; entitlement of the Employer to make claims under it.", keywords: ["performance security","bond","guarantee"] },
  { id: "4.3",  title: "Contractor's Representative", summary: "Appointment of and requirements for the Contractor's Representative.", keywords: ["contractor's representative"] },
  { id: "4.4",  title: "Subcontractors", summary: "Restrictions on subcontracting; consent of the Engineer.", keywords: ["subcontractors","subcontracting"] },
  { id: "4.5",  title: "Assignment of Benefit of Subcontract", summary: "Assignment of subcontract benefits surviving subcontractor's obligations.", keywords: ["assignment","subcontract"] },
  { id: "4.6",  title: "Co-operation", summary: "Contractor to allow opportunities for other contractors, the Employer's personnel and authorities; entitlement to time/cost where instructed otherwise than in the Contract.", keywords: ["co-operation","other contractors"] },
  { id: "4.7",  title: "Setting Out", summary: "Contractor to set out the Works in relation to original points, lines and levels of reference; entitlement on errors in items of reference.", keywords: ["setting out","points","levels","reference"] },
  { id: "4.8",  title: "Safety Procedures", summary: "Contractor to comply with applicable safety regulations and provide safety on Site.", keywords: ["safety","procedures"] },
  { id: "4.9",  title: "Quality Assurance", summary: "Contractor to institute a quality assurance system to demonstrate compliance.", keywords: ["quality assurance","qa"] },
  { id: "4.10", title: "Site Data", summary: "Employer to make available data on Site conditions; Contractor responsible for interpretation.", keywords: ["site data","subsurface","investigation"] },
  { id: "4.11", title: "Sufficiency of the Accepted Contract Amount", summary: "Contractor deemed satisfied as to correctness and sufficiency of the Accepted Contract Amount.", keywords: ["sufficiency","accepted contract amount"] },
  { id: "4.12", title: "Unforeseeable Physical Conditions", summary: "Entitlement to time and cost for adverse physical conditions which an experienced contractor could not reasonably have foreseen.", keywords: ["unforeseeable","physical conditions","subsurface","entitlement"] },
  { id: "4.13", title: "Rights of Way and Facilities", summary: "Contractor to bear costs of obtaining rights of way and facilities outside the Site.", keywords: ["rights of way","facilities"] },
  { id: "4.14", title: "Avoidance of Interference", summary: "Contractor not to interfere with public convenience or third-party access.", keywords: ["interference","public","third party"] },
  { id: "4.15", title: "Access Route", summary: "Contractor responsible for suitability and availability of access routes.", keywords: ["access route"] },
  { id: "4.16", title: "Transport of Goods", summary: "Notice of transport of Plant or major items of Goods.", keywords: ["transport","goods","plant"] },
  { id: "4.17", title: "Contractor's Equipment", summary: "Contractor's Equipment deemed exclusively intended for execution of the Works.", keywords: ["equipment","plant"] },
  { id: "4.18", title: "Protection of the Environment", summary: "Contractor to take reasonable steps to protect the environment.", keywords: ["environment","protection"] },
  { id: "4.19", title: "Electricity, Water and Gas", summary: "Contractor responsible for provision of utilities subject to Particular Conditions.", keywords: ["electricity","water","gas","utilities"] },
  { id: "4.20", title: "Employer's Equipment and Free-Issue Material", summary: "Use, custody and risk of Employer's Equipment and free-issue material.", keywords: ["employer's equipment","free issue"] },
  { id: "4.21", title: "Progress Reports", summary: "Monthly progress reports to be submitted to the Engineer.", keywords: ["progress reports","monthly"] },
  { id: "4.22", title: "Security of the Site", summary: "Contractor responsible for keeping unauthorised persons off the Site.", keywords: ["security","site"] },
  { id: "4.23", title: "Contractor's Operations on Site", summary: "Restrictions on Contractor's operations on Site.", keywords: ["operations","site"] },
  { id: "4.24", title: "Fossils", summary: "Treatment and notice of fossils, antiquities and items of geological/archaeological interest.", keywords: ["fossils","antiquities","archaeology"] },

  // Clause 5 — Design (Yellow Book specific)
  { id: "5.1", title: "General Design Obligations", summary: "Contractor's design responsibility including fitness for the intended purpose defined in the Employer's Requirements.", keywords: ["design","obligations","fitness for purpose"] },
  { id: "5.2", title: "Contractor's Documents", summary: "Submission, review and approval of Contractor's Documents.", keywords: ["contractor's documents","review","approval"] },
  { id: "5.3", title: "Contractor's Undertaking", summary: "Contractor's undertaking that design, Contractor's Documents, execution and Works comply with the Contract and applicable laws.", keywords: ["undertaking","compliance"] },
  { id: "5.4", title: "Technical Standards and Regulations", summary: "Compliance with technical standards, building/construction regulations and other regulations applicable to the Works.", keywords: ["standards","regulations","codes"] },
  { id: "5.5", title: "Training", summary: "Contractor to train Employer's personnel as specified in the Employer's Requirements.", keywords: ["training","personnel"] },
  { id: "5.6", title: "As-Built Documents", summary: "Provision of as-built records and operation/maintenance manuals.", keywords: ["as-built","records","manuals"] },
  { id: "5.7", title: "Operation and Maintenance Manuals", summary: "Provision of O&M manuals before commencement of Tests on Completion.", keywords: ["operation","maintenance","manuals","o&m"] },
  { id: "5.8", title: "Design Error", summary: "Contractor to correct design errors at its cost; consequences for the Works.", keywords: ["design error","correction"] },

  // Clause 6 — Staff and Labour
  { id: "6.1", title: "Engagement of Staff and Labour", summary: "Contractor to make arrangements for engagement of staff and labour.", keywords: ["staff","labour","engagement"] },
  { id: "6.2", title: "Rates of Wages and Conditions of Labour", summary: "Compliance with prevailing rates and conditions of labour.", keywords: ["wages","labour conditions"] },
  { id: "6.3", title: "Persons in the Service of Employer", summary: "Restriction on recruiting Employer's personnel.", keywords: ["recruitment"] },
  { id: "6.4", title: "Labour Laws", summary: "Compliance with applicable labour laws.", keywords: ["labour laws"] },
  { id: "6.5", title: "Working Hours", summary: "Working hours unless otherwise stated; restrictions on out-of-hours work.", keywords: ["working hours"] },
  { id: "6.6", title: "Facilities for Staff and Labour", summary: "Provision of accommodation and welfare facilities.", keywords: ["facilities","accommodation"] },
  { id: "6.7", title: "Health and Safety", summary: "Contractor's obligations on health and safety on Site.", keywords: ["health","safety","ehs"] },
  { id: "6.8", title: "Contractor's Superintendence", summary: "Sufficient superintendence of the Works.", keywords: ["superintendence","supervision"] },
  { id: "6.9", title: "Contractor's Personnel", summary: "Qualifications and conduct of Contractor's Personnel; right of Engineer to require removal.", keywords: ["personnel","conduct","removal"] },
  { id: "6.10", title: "Records of Contractor's Personnel and Equipment", summary: "Monthly returns of personnel and equipment.", keywords: ["records","returns"] },
  { id: "6.11", title: "Disorderly Conduct", summary: "Contractor to take precautions to prevent unlawful or disorderly conduct.", keywords: ["disorderly","conduct"] },

  // Clause 7 — Plant, Materials and Workmanship
  { id: "7.1", title: "Manner of Execution", summary: "Manufacture, materials and execution to be in accordance with the Contract and recognised good practice.", keywords: ["manner","execution","good practice"] },
  { id: "7.2", title: "Samples", summary: "Submission of samples for review.", keywords: ["samples"] },
  { id: "7.3", title: "Inspection", summary: "Engineer's right to inspect, examine, measure and test materials and workmanship.", keywords: ["inspection","examination"] },
  { id: "7.4", title: "Testing", summary: "Tests other than Tests on Completion; entitlement to time/cost for additional tests not contemplated by the Contract.", keywords: ["testing","tests"] },
  { id: "7.5", title: "Rejection", summary: "Rejection of defective Plant, Materials or workmanship and Contractor's obligation to make good.", keywords: ["rejection","defective"] },
  { id: "7.6", title: "Remedial Work", summary: "Engineer's power to instruct remedial work; consequences if Contractor fails to comply.", keywords: ["remedial","work"] },
  { id: "7.7", title: "Ownership of Plant and Materials", summary: "Transfer of ownership in Plant and Materials.", keywords: ["ownership","plant","materials"] },
  { id: "7.8", title: "Royalties", summary: "Contractor to pay royalties for natural materials obtained from outside the Site.", keywords: ["royalties"] },

  // Clause 8 — Commencement, Delays and Suspension
  { id: "8.1", title: "Commencement of Works", summary: "Engineer to give notice of the Commencement Date; Contractor to commence as soon as reasonably practicable thereafter.", keywords: ["commencement","start"] },
  { id: "8.2", title: "Time for Completion", summary: "Contractor to complete the Works within the Time for Completion, including passing the Tests on Completion.", keywords: ["time for completion","tfc"] },
  { id: "8.3", title: "Programme", summary: "Contractor to submit a detailed time programme within 28 days of receipt of the notice under Sub-Clause 8.1, and revised programmes whenever the previous programme is inconsistent with actual progress; supporting report.", keywords: ["programme","schedule","cwp","baseline"] },
  { id: "8.4", title: "Extension of Time for Completion", summary: "Contractor entitled to an extension of the Time for Completion if completion is or will be delayed by: (a) a Variation, (b) a cause of delay giving an entitlement under a Sub-Clause of these Conditions, (c) exceptionally adverse climatic conditions, (d) Unforeseeable shortages in the availability of personnel or Goods caused by epidemic or governmental actions, or (e) any delay caused by, or attributable to, the Employer, the Employer's Personnel, or the Employer's other contractors.", keywords: ["extension","eot","time","8.4","delay"] },
  { id: "8.5", title: "Delays Caused by Authorities", summary: "Treatment of delays caused by public authorities lawfully acting in the Country.", keywords: ["delays","authorities"] },
  { id: "8.6", title: "Rate of Progress", summary: "Engineer's right to instruct revised methods if progress is too slow; cost of accelerated methods borne by Contractor unless caused by Employer.", keywords: ["rate of progress","acceleration"] },
  { id: "8.7", title: "Delay Damages", summary: "Liquidated damages payable by Contractor for delay in completion of the Works or a Section.", keywords: ["delay damages","liquidated damages","ld","lds"] },
  { id: "8.8", title: "Suspension of Work", summary: "Engineer may at any time instruct the Contractor to suspend progress.", keywords: ["suspension","stop work"] },
  { id: "8.9", title: "Consequences of Suspension", summary: "Entitlement to time and cost arising from a Sub-Clause 8.8 suspension, subject to certain exclusions.", keywords: ["consequences","suspension","entitlement"] },
  { id: "8.10", title: "Payment for Plant and Materials in Event of Suspension", summary: "Payment for Plant and Materials affected by a suspension.", keywords: ["payment","suspension","plant","materials"] },
  { id: "8.11", title: "Prolonged Suspension", summary: "Right to request permission to proceed if a suspension exceeds 84 days; right to treat omission as a Variation or terminate.", keywords: ["prolonged","suspension","84 days"] },
  { id: "8.12", title: "Resumption of Work", summary: "Procedure on resumption after suspension.", keywords: ["resumption","resume"] },

  // Clause 9 — Tests on Completion
  { id: "9.1", title: "Contractor's Obligations", summary: "Contractor to carry out the Tests on Completion in accordance with the Contract.", keywords: ["tests on completion","obligations"] },
  { id: "9.2", title: "Delayed Tests", summary: "Engineer's power to require tests if Contractor fails to carry them out within stipulated period.", keywords: ["delayed tests"] },
  { id: "9.3", title: "Retesting", summary: "Right to retest if the Works fail; cost allocation.", keywords: ["retesting","retest"] },
  { id: "9.4", title: "Failure to Pass Tests on Completion", summary: "Consequences of failure to pass Tests on Completion: rejection, reduction in Contract Price, or deemed taking-over.", keywords: ["failure","tests on completion","rejection"] },

  // Clause 10 — Employer's Taking Over
  { id: "10.1", title: "Taking Over of the Works and Sections", summary: "Issue of the Taking-Over Certificate when the Works are complete and have passed the Tests on Completion.", keywords: ["taking over","toc","completion"] },
  { id: "10.2", title: "Taking Over of Parts of the Works", summary: "Taking-over of parts of the Works in certain circumstances.", keywords: ["parts","taking over"] },
  { id: "10.3", title: "Interference with Tests on Completion", summary: "Entitlement to time/cost where the Employer prevents the Tests on Completion.", keywords: ["interference","tests on completion"] },
  { id: "10.4", title: "Surfaces Requiring Reinstatement", summary: "Reinstatement of surfaces of which a Taking-Over Certificate has been issued is not required.", keywords: ["reinstatement","surfaces"] },

  // Clause 11 — Defects Liability
  { id: "11.1", title: "Completion of Outstanding Work and Remedying Defects", summary: "Contractor's obligation to complete outstanding work and remedy defects during the Defects Notification Period.", keywords: ["defects","outstanding work","dnp"] },
  { id: "11.2", title: "Cost of Remedying Defects", summary: "Allocation of cost of remedying defects.", keywords: ["cost","defects"] },
  { id: "11.3", title: "Extension of Defects Notification Period", summary: "Extension where Works/Section/major item cannot be used by reason of a defect or damage.", keywords: ["extension","dnp","defects notification"] },
  { id: "11.4", title: "Failure to Remedy Defects", summary: "Employer's remedies for failure to remedy defects.", keywords: ["failure","remedy","defects"] },
  { id: "11.5", title: "Removal of Defective Work", summary: "Right to require removal of defective items from Site.", keywords: ["removal","defective"] },
  { id: "11.6", title: "Further Tests", summary: "Right to require further tests after remedy of a defect.", keywords: ["further tests"] },
  { id: "11.7", title: "Right of Access", summary: "Contractor's right of access for the purpose of remedying defects.", keywords: ["access","defects"] },
  { id: "11.8", title: "Contractor to Search", summary: "Contractor's obligation to search for cause of defect if instructed.", keywords: ["search","cause"] },
  { id: "11.9", title: "Performance Certificate", summary: "Issue of the Performance Certificate after expiry of the latest Defects Notification Period; only certificate deemed to constitute acceptance.", keywords: ["performance certificate"] },
  { id: "11.10", title: "Unfulfilled Obligations", summary: "Survival of unfulfilled obligations after Performance Certificate.", keywords: ["unfulfilled","obligations"] },
  { id: "11.11", title: "Clearance of Site", summary: "Removal of Contractor's Equipment from Site upon Performance Certificate.", keywords: ["clearance","site"] },

  // Clause 12 — Tests after Completion
  { id: "12.1", title: "Procedure for Tests after Completion", summary: "Procedure for tests after completion as specified in the Employer's Requirements.", keywords: ["tests after completion","procedure"] },
  { id: "12.2", title: "Delayed Tests", summary: "Consequences of delays to tests after completion.", keywords: ["delayed tests"] },
  { id: "12.3", title: "Retesting", summary: "Retesting following failure of tests after completion.", keywords: ["retesting"] },
  { id: "12.4", title: "Failure to Pass Tests after Completion", summary: "Consequences of failure to pass tests after completion, including non-performance damages.", keywords: ["failure","non-performance damages"] },

  // Clause 13 — Variations and Adjustments
  { id: "13.1", title: "Right to Vary", summary: "Engineer may initiate Variations at any time prior to issuing the Taking-Over Certificate, by instruction or by request for proposal.", keywords: ["right to vary","variation"] },
  { id: "13.2", title: "Value Engineering", summary: "Contractor may submit value engineering proposals.", keywords: ["value engineering","ve"] },
  { id: "13.3", title: "Variation Procedure", summary: "Procedure for instructing and pricing Variations; Contractor's notice prior to commencement of variation work.", keywords: ["variation procedure","13.3"] },
  { id: "13.4", title: "Payment in Applicable Currencies", summary: "Currency adjustments arising from Variations.", keywords: ["payment","currencies","variation"] },
  { id: "13.5", title: "Provisional Sums", summary: "Use of Provisional Sums and how Contractor is paid.", keywords: ["provisional sum","ps"] },
  { id: "13.6", title: "Daywork", summary: "Use of dayworks for varied work of minor or incidental nature.", keywords: ["daywork"] },
  { id: "13.7", title: "Adjustments for Changes in Legislation", summary: "Entitlement to adjustment of the Contract Price and Time for Completion for changes in laws of the Country occurring after the Base Date.", keywords: ["change in law","legislation","adjustment","13.7"] },
  { id: "13.8", title: "Adjustments for Changes in Cost", summary: "Adjustments for rise or fall in the cost of labour, Goods and other inputs (price escalation), where stipulated in the Particular Conditions.", keywords: ["price adjustment","escalation","cost","13.8"] },

  // Clause 14 — Contract Price and Payment
  { id: "14.1", title: "The Contract Price", summary: "Contract Price agreed in the Contract Agreement, subject to adjustments under the Conditions.", keywords: ["contract price"] },
  { id: "14.2", title: "Advance Payment", summary: "Provision and repayment of Advance Payment, against an Advance Payment Guarantee.", keywords: ["advance payment","apg"] },
  { id: "14.3", title: "Application for Interim Payment Certificates", summary: "Submission of monthly Statements with supporting documents.", keywords: ["interim payment","ipc","statement","application"] },
  { id: "14.4", title: "Schedule of Payments", summary: "Where Schedule of Payments is included, payment by reference to it.", keywords: ["schedule of payments"] },
  { id: "14.5", title: "Plant and Materials Intended for the Works", summary: "Payment for Plant and Materials shipped or delivered.", keywords: ["plant","materials","payment"] },
  { id: "14.6", title: "Issue of Interim Payment Certificates", summary: "Engineer to issue IPCs within 28 days of receiving Statement; minimum amount.", keywords: ["ipc","issue","28 days"] },
  { id: "14.7", title: "Payment", summary: "Time for payment by the Employer of certified amounts.", keywords: ["payment","time","56 days"] },
  { id: "14.8", title: "Delayed Payment", summary: "Contractor's entitlement to financing charges on delayed payments.", keywords: ["delayed payment","financing charges","interest"] },
  { id: "14.9", title: "Payment of Retention Money", summary: "Release of Retention Money upon Taking-Over and end of DNP.", keywords: ["retention","release"] },
  { id: "14.10", title: "Statement at Completion", summary: "Submission of Statement at Completion.", keywords: ["statement at completion"] },
  { id: "14.11", title: "Application for Final Payment Certificate", summary: "Submission of draft Final Statement and supporting documents within 56 days after Performance Certificate.", keywords: ["final payment","fpc","application"] },
  { id: "14.12", title: "Discharge", summary: "Contractor's discharge confirming Final Statement represents full and final settlement.", keywords: ["discharge","full and final"] },
  { id: "14.13", title: "Issue of Final Payment Certificate", summary: "Engineer to issue Final Payment Certificate within 28 days after receiving Final Statement and discharge.", keywords: ["fpc","issue"] },
  { id: "14.14", title: "Cessation of Employer's Liability", summary: "Limitation of Employer's liability after Final Payment Certificate, subject to specified exceptions.", keywords: ["cessation","liability"] },
  { id: "14.15", title: "Currencies of Payment", summary: "Currencies in which the Contract Price is paid.", keywords: ["currencies","payment"] },

  // Clause 15 — Termination by Employer
  { id: "15.1", title: "Notice to Correct", summary: "Engineer's notice requiring Contractor to make good a failure to perform any obligation under the Contract.", keywords: ["notice to correct","ntc"] },
  { id: "15.2", title: "Termination by Employer", summary: "Grounds entitling the Employer to terminate, including failure to comply with notice to correct, abandonment, sub-letting without consent, becoming bankrupt, etc.", keywords: ["termination","employer","default"] },
  { id: "15.3", title: "Valuation at Date of Termination", summary: "Valuation of work, Plant and Materials at date of termination.", keywords: ["valuation","termination"] },
  { id: "15.4", title: "Payment after Termination", summary: "Payment to Contractor after termination by Employer.", keywords: ["payment","termination"] },
  { id: "15.5", title: "Employer's Entitlement to Termination for Convenience", summary: "Termination by Employer for convenience and consequences.", keywords: ["termination","convenience"] },

  // Clause 16 — Suspension and Termination by Contractor
  { id: "16.1", title: "Contractor's Entitlement to Suspend Work", summary: "Right to suspend or reduce rate of work on failure of Engineer to certify or Employer to pay or to provide reasonable evidence of financial arrangements.", keywords: ["suspend","contractor","entitlement"] },
  { id: "16.2", title: "Termination by Contractor", summary: "Grounds entitling the Contractor to terminate, including failure to certify/pay, prolonged suspension, Employer's bankruptcy, Employer's substantial breach.", keywords: ["termination","contractor"] },
  { id: "16.3", title: "Cessation of Work and Removal of Contractor's Equipment", summary: "Procedure following termination by Contractor.", keywords: ["cessation","removal"] },
  { id: "16.4", title: "Payment on Termination", summary: "Payments due to Contractor on termination under 16.2 including loss of profit.", keywords: ["payment","termination","loss of profit"] },

  // Clause 17 — Risk and Responsibility
  { id: "17.1", title: "Indemnities", summary: "Contractor's and Employer's indemnities.", keywords: ["indemnity","indemnities"] },
  { id: "17.2", title: "Contractor's Care of the Works", summary: "Contractor responsible for care of the Works from Commencement Date until Taking-Over Certificate.", keywords: ["care of works"] },
  { id: "17.3", title: "Employer's Risks", summary: "List of Employer's Risks: war, rebellion, riot, ionising radiation, pressure waves from sonic aircraft, use/occupation by Employer, Employer's design, etc.", keywords: ["employer's risks"] },
  { id: "17.4", title: "Consequences of Employer's Risks", summary: "Entitlement to time and cost for loss or damage caused by an Employer's Risk.", keywords: ["consequences","employer's risks"] },
  { id: "17.5", title: "Intellectual and Industrial Property Rights", summary: "Indemnification against IPR claims; allocation of responsibility.", keywords: ["intellectual property","ipr"] },
  { id: "17.6", title: "Limitation of Liability", summary: "Aggregate cap on liability and exclusion of indirect/consequential loss, subject to specified carve-outs.", keywords: ["limitation","liability","cap","consequential"] },

  // Clause 18 — Insurance
  { id: "18.1", title: "General Requirements for Insurances", summary: "Allocation of insuring Party and general principles.", keywords: ["insurance","general"] },
  { id: "18.2", title: "Insurance for Works and Contractor's Equipment", summary: "Insurance of the Works, Plant, Materials and Contractor's Equipment.", keywords: ["car","contractors all risk","insurance"] },
  { id: "18.3", title: "Insurance against Injury to Persons and Damage to Property", summary: "Third-party liability insurance.", keywords: ["third party","liability","insurance"] },
  { id: "18.4", title: "Insurance for Contractor's Personnel", summary: "Workmen's compensation / personnel insurance.", keywords: ["workmen","personnel","insurance"] },

  // Clause 19 — Force Majeure
  { id: "19.1", title: "Definition of Force Majeure", summary: "Events qualifying as Force Majeure: exceptional events beyond Party's control, not reasonably foreseeable, not avoidable, not substantially attributable to the other Party.", keywords: ["force majeure","fm","exceptional"] },
  { id: "19.2", title: "Notice of Force Majeure", summary: "Notice to be given within 14 days of becoming aware of the event.", keywords: ["notice","force majeure","14 days"] },
  { id: "19.3", title: "Duty to Minimise Delay", summary: "Each Party's duty to minimise delay caused by Force Majeure.", keywords: ["minimise","delay"] },
  { id: "19.4", title: "Consequences of Force Majeure", summary: "Entitlement to extension of time and cost (cost limited for natural events).", keywords: ["consequences","force majeure","entitlement"] },
  { id: "19.5", title: "Force Majeure Affecting Subcontractor", summary: "Subcontractor's wider FM entitlement does not extend Contractor's entitlement.", keywords: ["subcontractor","force majeure"] },
  { id: "19.6", title: "Optional Termination, Payment and Release", summary: "Right of either Party to terminate after 84 days continuous or 140 days aggregate Force Majeure.", keywords: ["termination","force majeure","84 days","140 days"] },
  { id: "19.7", title: "Release from Performance under the Law", summary: "Release if event renders performance impossible or unlawful.", keywords: ["release","frustration"] },

  // Clause 20 — Claims, Disputes and Arbitration
  { id: "20.1", title: "Contractor's Claims", summary: "Contractor must give notice to the Engineer as soon as practicable, and not later than 28 days after the Contractor became aware (or should have become aware) of the event or circumstance giving rise to the claim. Failure to give notice within 28 days bars the claim.", keywords: ["claim","notice","28 days","20.1","time bar"] },
  { id: "20.2", title: "Appointment of the Dispute Adjudication Board", summary: "Appointment of the DAB by the date stated in the Appendix to Tender (or 28 days after a Party gives notice of intention to refer a dispute to a DAB).", keywords: ["dab","dispute adjudication board","appointment"] },
  { id: "20.3", title: "Failure to Agree DAB", summary: "Procedure where Parties fail to agree on appointment of the DAB.", keywords: ["failure","agree","dab"] },
  { id: "20.4", title: "Obtaining Dispute Adjudication Board's Decision", summary: "Reference of dispute to DAB; DAB to give decision within 84 days; binding on both Parties unless and until revised in amicable settlement or arbitration.", keywords: ["dab decision","84 days","reference","20.4"] },
  { id: "20.5", title: "Amicable Settlement", summary: "Parties to attempt amicable settlement before commencement of arbitration; arbitration may be commenced 56 days after notice of dissatisfaction.", keywords: ["amicable","settlement","56 days","20.5"] },
  { id: "20.6", title: "Arbitration", summary: "Final settlement by international arbitration under the Rules of Arbitration of the ICC by three arbitrators (default), unless otherwise stated in the Particular Conditions.", keywords: ["arbitration","icc","20.6"] },
  { id: "20.7", title: "Failure to Comply with Dispute Adjudication Board's Decision", summary: "Direct reference to arbitration where a Party fails to comply with a DAB decision that has become final and binding.", keywords: ["failure","dab","compliance"] },
  { id: "20.8", title: "Expiry of Dispute Adjudication Board's Appointment", summary: "Procedure when there is no DAB in place at the time a dispute arises.", keywords: ["expiry","dab"] },
];

// Build a fast lookup by clause id (e.g. "8.4" → object)
const FIDIC_CLAUSE_INDEX = Object.fromEntries(
  FIDIC_YB_1999_CLAUSES.map(c => [c.id, c])
);

/**
 * Extract clause numbers (e.g. "8.4", "20.1", "13.7") from arbitrary text.
 * Returns a deduplicated array of clause ids that exist in our index.
 */
function extractClauseNumbers(text) {
  if (!text) return [];
  const matches = String(text).match(/\b(\d{1,2}\.\d{1,2}(?:\.\d{1,2})?)\b/g) || [];
  const seen = new Set();
  const out = [];
  for (const m of matches) {
    if (FIDIC_CLAUSE_INDEX[m] && !seen.has(m)) {
      seen.add(m);
      out.push(m);
    }
  }
  return out;
}
