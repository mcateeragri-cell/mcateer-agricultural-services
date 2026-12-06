export async function db(path:string, method='GET', body?:unknown){
  const url=process.env.SHOP_SUPABASE_URL;
  const key=process.env.SHOP_SUPABASE_SECRET_KEY;

  if(!url||!key||!key.startsWith('sb_secret_')){
    throw Error('Store database not configured');
  }

  const r=await fetch(
    `${url.replace(/\/$/,'')}/rest/v1/${path}`,
    {
      method,
      headers:{
        apikey:key,
        'Content-Type':'application/json',
        Prefer:'return=representation'
      },
      body:body===undefined?undefined:JSON.stringify(body),
      cache:'no-store'
    }
  );

  if(!r.ok){
    console.error('[Shop database] HTTP',r.status);
    throw Error(`Database operation failed (${r.status})`);
  }

  return r.json();
}

export const configured=()=>Boolean(
  process.env.SHOP_SUPABASE_URL &&
  process.env.SHOP_SUPABASE_SECRET_KEY?.startsWith('sb_secret_')
);
