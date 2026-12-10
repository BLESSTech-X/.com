(()=>{"use strict";
const form=document.getElementById("contactForm");if(!form)return;
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const service=$("service"),message=$("message"),preview=$("selectedServicePreview"),serviceImage=$("selectedServiceImage"),serviceTitle=$("selectedServiceTitle"),servicePrice=$("selectedServicePrice"),serviceDescription=$("selectedServiceDescription"),serviceFeatures=$("selectedServiceFeatures");
const requestedService=params.get("service")||"";
if(service&&requestedService){let option=Array.from(service.options).find(o=>o.value===requestedService);if(!option){option=document.createElement("option");option.value=requestedService;option.textContent=params.get("service_name")||requestedService.replace(/[-_]/g," ");service.append(option);}service.value=requestedService;}
if(message&&params.get("message")&&!message.value)message.value=params.get("message").slice(0,3000);
const serviceName=params.get("service_name")||"";
const serviceImageUrl=params.get("service_image")||"";
const servicePriceText=params.get("service_price")||"";
const serviceDescriptionText=params.get("service_details")||params.get("service_description")||"";
const serviceFeatureList=(params.get("service_features")||"").split(" • ").filter(Boolean).slice(0,12);
if(preview&&serviceName){if(serviceImageUrl&&/^https:\/\//i.test(serviceImageUrl)){serviceImage.src=serviceImageUrl;serviceImage.hidden=false;}else serviceImage.hidden=true;serviceTitle.textContent=serviceName;servicePrice.textContent=servicePriceText;serviceDescription.textContent=serviceDescriptionText;serviceFeatures.innerHTML=serviceFeatureList.map(x=>"<li>"+x.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))+"</li>").join("");preview.hidden=false;}
const error=$("formError"),success=$("formSuccess"),button=form.querySelector('button[type="submit"]');
const show=(el,text)=>{if(!el)return;el.textContent=text;el.hidden=false;el.style.display="block";};
form.addEventListener("submit",async event=>{
 event.preventDefault();if(!form.reportValidity())return;
 const original=button.textContent;button.disabled=true;button.textContent="Sending enquiry…";
 if(error){error.hidden=true;error.textContent="";}
 if(success){success.hidden=true;success.textContent="";}
 const value=name=>String(form.elements[name]?.value||"").trim();
 const payload={
  name:value("name"),email:value("email"),phone:value("phone"),business:value("business"),
  service:serviceName||form.elements.service?.selectedOptions?.[0]?.textContent?.trim()||value("service"),service_id:value("service"),service_image:serviceImageUrl,service_price:servicePriceText,service_description:serviceDescriptionText,service_features:serviceFeatureList,service_gallery:(params.get("service_gallery")||"").split("|").filter(Boolean).slice(0,6),message:value("message"),company_website:value("company_website"),
  referrer:document.referrer,landing_page:location.href,
  entry_point:params.get("entry_point")||"contact_form",
  utm_source:params.get("utm_source")||"",utm_medium:params.get("utm_medium")||"",
  utm_campaign:params.get("utm_campaign")||"",utm_content:params.get("utm_content")||"",utm_term:params.get("utm_term")||""
 };
 try{
  const response=await fetch("/api/enquiries",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||"We could not save your enquiry. Please try again.");
  const successScreen=$("quoteSuccessScreen"),successMessage=$("quoteSuccessMessage");
  if(successScreen){
   if(successMessage)successMessage.textContent=result.message||"Your quotation request has been sent to AEmet Systems.";
   const footnote=successScreen.querySelector(".quote-success-footnote");
   if(footnote&&!result.accountActivationSent)footnote.textContent=result.accountActivationMessage||"Your enquiry is safely saved. AEmet Systems will contact you to arrange workspace access.";
   form.hidden=true;successScreen.hidden=false;
   successScreen.scrollIntoView({behavior:"smooth",block:"center"});
  }else show(success,result.message||"Thank you. Your enquiry has been sent to AEmet Systems.");
  form.reset();
  if(service&&requestedService)service.value=requestedService;
 }catch(err){
  const wa="https://wa.me/260979603741?text="+encodeURIComponent("Hello AEmet Systems. My enquiry could not be submitted through the website.\nName: "+payload.name+"\nService: "+payload.service+"\nPhone: "+payload.phone+"\nEmail: "+payload.email+"\nBusiness: "+payload.business+"\nMessage: "+payload.message);
  if(error){error.innerHTML="";error.append(document.createTextNode(err.message+" "));const link=document.createElement("a");link.href=wa;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Continue on WhatsApp";error.append(link);error.hidden=false;error.style.display="block";}
 }finally{button.disabled=false;button.textContent=original;}
});
})();