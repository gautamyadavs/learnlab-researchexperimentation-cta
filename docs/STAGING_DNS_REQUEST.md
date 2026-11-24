# LearnLab Staging DNS Request

Subject: DNS records needed for LearnLab Studies staging email

Please add the following records to the existing `learnlab.org` DNS zone in
Porkbun. These records authorize Resend to send authentication email from
`no-reply@auth-staging.learnlab.org`. They do not change the LearnLab website,
nameservers, or existing mail routing.

| Type | Host | Value | TTL |
| --- | --- | --- | --- |
| TXT | `resend._domainkey.auth-staging` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCkEdyxewC1pfngPXApzsk3ieH+qhOFPLhlqRFse/DspV4HuAvG0YQJLmuGSTfenvwIt8aJSyKlNhOneSr4DTNPM7j9GVuaOluOUSrPUw5qa5kYhs2z4unnxiuReh+QCGhe84olmGYK7yIIl2gY/LwENbuUgkFx8Hx5Law0cKAJ1wIDAQAB` | Automatic |
| CNAME | `rsend.auth-staging` | `rsend-apne1.forge.rmta.net` | Automatic |
| CNAME | `send.auth-staging` | `send.forge.rmta.net` | Automatic |
| TXT | `_dmarc.auth-staging` | `v=DMARC1; p=none;` | Automatic |

The first three records are required for Resend verification. The scoped DMARC
record is recommended for the staging sender. Please do not replace or modify
any existing records, and do not change the authoritative nameservers.

Once the records are saved, tell the LearnLab Studies staging administrator so
the records can be checked publicly and the Resend domain can be verified.
