const role=process.env.SITE_ROLE;
if(!['storefront','admin'].includes(role))throw Error('Set SITE_ROLE to storefront or admin');
const source=await import('./main.mjs');
