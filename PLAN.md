# Inspection and implementation plan

The input contains 24 messages and 13 ticket records, exported at 07:00 on December 11, 2026 (+05:30). Treat the export as a snapshot. Match exact IDs, classify using ordered rules, check dates against the processing clock, then produce drafts and validate one record per message. Test with synthetic fixtures and the supplied input.

| Email | Case and intended handling |
| --- | --- |
| m01 | Scheduled today, no arrival confirmation. Review |
| m02 | Refund without transaction data. Review |
| m03 | Repeated unresolved complaint, closed ticket. Review |
| m04 | Hinglish, unassigned. Review |
| m05 | Scheduled status. Draft if fresh |
| m06 | Vendor payment reminder. Review |
| m07 | Follow-up on same-day visit, no arrival data. Review |
| m08 | Warranty documents and sensitive identifier. Review without identifier |
| m09 | Scheduled date. Draft if fresh |
| m10 | Awaiting part. Draft recorded status if fresh |
| m11 | Burning smell and power loss. Urgent |
| m12 | Scheduled status. Draft if fresh |
| m13 | Cancellation. Review |
| m14 | Unmatched short ID. Review |
| m15 | Repeated unresolved complaint. Review |
| m16 | Vendor solicitation. Review |
| m17 | Scheduled status. Draft if fresh |
| m18 | Refund without transaction data. Review |
| m19 | Scheduled status. Draft if fresh |
| m20 | Alleged misconduct and cash demand. Urgent |
| m21 | Unknown ticket. Review |
| m22 | Follow-up on scheduled status. Draft if fresh |
| m23 | New installation request without booking procedure. Review |
| m24 | Hinglish, exact spaced ID, product unspecified. Draft if fresh |

The planned drafts depend on snapshot freshness and processing time. No messages are sent.
