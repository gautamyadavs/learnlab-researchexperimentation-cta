const basePath=process.env.NEXT_PUBLIC_BASE_PATH||''
if(basePath&&(!basePath.startsWith('/')||basePath.endsWith('/')))throw new Error('Invalid NEXT_PUBLIC_BASE_PATH.')
if(Object.keys(process.env).some(key=>key.startsWith('NEXT_PUBLIC_')&&/MYSQL|PASSWORD|SECRET|SUPABASE/.test(key)))throw new Error('Server configuration or obsolete Supabase configuration is present in browser build variables.')
console.log('Standalone build configuration is valid. Database credentials are runtime-only.')
