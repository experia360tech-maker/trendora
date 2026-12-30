import { Link } from 'react-router-dom';

const policies = {
  '/shipping-policy': { title: 'Shipping Policy', sections: [
    ['Delivery address', 'Provide a complete delivery address, postal code, and reachable phone number. Review the address before confirming your order. Delivery options depend on your location and the seller.'],
    ['Shipping charges', 'Any shipping charge or free-shipping offer that applies will be shown in your bag or at checkout before you place the order.'],
    ['Dispatch and delivery', 'Marketplace sellers prepare and dispatch items. Items from different sellers may arrive separately, and delivery estimates can change due to courier or local conditions.'],
    ['Tracking and delays', 'Check your order details for available status updates. If an order is delayed or marked delivered but has not arrived, contact hello@trendora.com with your order details.'],
  ]},
  '/privacy-policy': { title: 'Privacy Policy', sections: [
    ['Information we collect', 'When you create an account, shop, contact support, or request a return, we may collect your name, email address, phone number, delivery address, account and order details, reviews, and messages you send us.'],
    ['How we use and share information', 'We use information to manage accounts, process purchases and returns, provide support, maintain store security, and keep required business records. Sellers and delivery providers may receive information needed to fulfil an order.'],
    ['Storage and choices', 'Browser storage may keep session, cart, and preference information available. You can manage account details through your account. Clearing browser storage may remove saved session or cart information.'],
    ['Retention and requests', 'We retain information as needed to provide the service and meet legal, tax, security, or dispute-resolution requirements. You may request access, correction, or deletion by contacting hello@trendora.com, subject to records we must retain.'],
  ]},
  '/returns-and-refunds': { title: 'Returns & Refunds', sections: [
    ['Return window', 'Request a return within seven days of delivery. Keep the item, tags, accessories, and original packaging together while the request is reviewed.'],
    ['How to request a return', 'Open the order in your account and submit a return request for the item, including the reason. If the option is unavailable, contact hello@trendora.com with your order details.'],
    ['Damaged, faulty, or incorrect items', 'Describe the issue and keep photos of the item and packaging. Send your order details to hello@trendora.com so the request can be reviewed.'],
    ['Review and refunds', 'Follow the return instructions provided after your request is reviewed. Refund eligibility, amount, and timing are confirmed when the return is processed.'],
  ]},
  '/terms-and-conditions': { title: 'Terms & Conditions', sections: [
    ['Using the marketplace', 'These terms apply when you browse or shop through TRENDORA. Provide accurate account and delivery information, keep sign-in details private, and use the service lawfully.'],
    ['Products and prices', 'Review each listing, including seller, description, size, colour, availability, and price, before ordering. Applicable charges and the order total are shown at checkout.'],
    ['Orders and payment', 'Placing an order means you agree to pay the amount shown at checkout for the items ordered. Sellers may fulfil parts of an order separately.'],
    ['Other policies', 'Our Shipping Policy, Returns & Refunds page, and Privacy Policy describe those topics. Nothing here limits rights that apply under law.'],
  ]},
};

export default function PolicyPage({path}:{path:string}){
  const policy=policies[path as keyof typeof policies]||policies['/privacy-policy'];
  return <main className="simple-page wrap" style={{maxWidth:820,paddingTop:48,paddingBottom:64,lineHeight:1.7}}>
    <div className="breadcrumbs"><Link to="/">Home</Link> / {policy.title}</div><small>THE TRENDORA EDIT</small><h1>{policy.title}</h1>
    {policy.sections.map(([heading,body])=><section key={heading} style={{marginTop:28}}><h2>{heading}</h2><p>{body}</p></section>)}
    <section style={{marginTop:32,borderTop:'1px solid #ddd',paddingTop:20}}><h2>Contact TRENDORA</h2><p>Email <a href="mailto:hello@trendora.com">hello@trendora.com</a> with policy questions.</p></section>
  </main>;
}
