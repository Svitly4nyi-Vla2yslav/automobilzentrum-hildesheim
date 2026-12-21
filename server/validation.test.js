import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inquirySchema,imageExtension,vehicleSchema} from './validation.js';
test('rejects invalid requests, invalid photos and negative prices',()=>{assert.equal(inquirySchema.safeParse({kind:'kontakt',consent:false,data:{name:'Test',email:'bad'}}).success,false);assert.equal(inquirySchema.safeParse({kind:'kontakt',consent:true,data:{name:'Test',email:'test@example.com'}}).success,true);assert.equal(imageExtension(Buffer.from('<html>fake image</html>')),null);assert.equal(vehicleSchema.safeParse({price:-10}).success,false)});
