import {describe,it,expect} from 'vitest';
import {blankProduct,INITIAL_PRODUCTS,filterProducts,imageUploadError,MAX_IMAGE_BYTES,productStatus} from '@/data/products-data';
describe('reference product values',()=>{
 it('starts with an empty catalog',()=>expect(INITIAL_PRODUCTS).toEqual([]));
 it('filters customer-entered products by name and category',()=>{const wire={...blankProduct(),id:'test-wire',name:'نحاس',category:'الأسلاك'};expect(filterProducts([wire],'نحاس','الأسلاك','all')).toEqual([wire]);});
 it('marks an archived product inactive',()=>expect(productStatus({...blankProduct(),active:false,stock:0})).toBe('inactive'));
 it('limits product images to five',()=>expect(imageUploadError(Array.from({length:6},()=>({type:'image/png',size:100})),0)).not.toBeNull());
 it('allows five images',()=>expect(imageUploadError(Array.from({length:5},()=>({type:'image/png',size:100})),0)).toBeNull());
 it('limits image bytes to 5MB',()=>{expect(MAX_IMAGE_BYTES).toBe(5242880);expect(imageUploadError([{type:'image/png',size:5242881}],0)).not.toBeNull();expect(imageUploadError([{type:'image/png',size:5242880}],0)).toBeNull();});
});
