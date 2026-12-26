// Edit your business details here. Every page reads this file.
// Leave a value empty ("") and the site shows "to be added" in its place.
window.VAYUN = {
  phone: "",      // for example "+91 98xxx xxxxx"
  whatsapp: "",   // digits only, with country code. When set, enquiries open in WhatsApp
  email: "info@vayunearthing.com",
  address: "",    // full office address
  hours: "Monday to Friday 9:00 to 18:00, Saturday 10:00 to 16:00",

  // Web address of the Google Sheet script that saves and returns customer reviews.
  // While it is empty, a review opens in WhatsApp or email instead.
  reviewsUrl: "",

  // Reviews you add by hand. Real customer feedback only. Copy the example line, remove the // in front and fill it in.
  testimonials: [
    // { text: "What the customer said", name: "Customer name", role: "Business, city", building: "home", rating: 5 },
    // building picks the picture: home, office, factory, solar, tower or hospital
  ]
};
