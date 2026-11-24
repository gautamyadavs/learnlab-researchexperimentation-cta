import nodemailer from 'nodemailer'
async function main(){
  if(process.env.SMTP_HOST!=='relay.andrew.cmu.edu'||process.env.SMTP_PORT!=='25')throw new Error('The production rehearsal requires the verified CMU mail relay.')
  const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port:25,secure:false,requireTLS:true,tls:{rejectUnauthorized:true}})
  try{
    await transport.verify()
    if(process.argv.includes('--send-setup-check')){
      const result=await transport.sendMail({from:process.env.SMTP_FROM,to:'gyadav@andrew.cmu.edu',subject:'LearnLab HCII production mail check',text:'This is the setup check for LearnLab account verification and recovery through the CMU mail relay. The production application has been prepared on HCII. This message contains no password or study data. No action is required in this email.'})
      if(!result.accepted?.length||result.rejected?.length)throw new Error('The CMU relay did not accept the setup message.')
      console.log('CMU relay accepted the one setup message to the owner. Inbox receipt still needs confirmation.')
    }else console.log('CMU SMTP connection and verified TLS passed; no message sent.')
  }finally{transport.close()}
}
main().catch(()=>{console.error('CMU mail check failed; leave production login disabled until delivery is resolved.');process.exitCode=1})
