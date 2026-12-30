export interface CountryLocationData {
  name: string;
  dialCode: string;
  states: Record<string, string[]>;
}

export const LOCATIONS_BY_COUNTRY: Record<string, CountryLocationData> = {
  India: {
    name: 'India',
    dialCode: '+91',
    states: {
      'Andhra Pradesh': [
        'Anantapur', 'Chittoor', 'East Godavari', 'Guntur', 'Kadapa', 'Krishna',
        'Kurnool', 'Nellore', 'Prakasam', 'Srikakulam', 'Visakhapatnam', 'Vizianagaram', 'West Godavari',
      ],
      'Arunachal Pradesh': [
        'Anjaw', 'Changlang', 'East Kameng', 'East Siang', 'Itanagar Capital Complex',
        'Lohit', 'Lower Subansiri', 'Papum Pare', 'Tawang', 'Tirap', 'West Kameng', 'West Siang',
      ],
      Assam: [
        'Barpeta', 'Bongaigaon', 'Cachar', 'Darrang', 'Dhemaji', 'Dhubri', 'Dibrugarh',
        'Goalpara', 'Golaghat', 'Guwahati (Kamrup Metro)', 'Jorhat', 'Kamrup', 'Kokrajhar',
        'Lakhimpur', 'Nagaon', 'Nalbari', 'Sivasagar', 'Sonitpur', 'Tinsukia',
      ],
      Bihar: [
        'Araria', 'Arwal', 'Aurangabad', 'Banka', 'Begusarai', 'Bhagalpur', 'Bhojpur',
        'Buxar', 'Darbhanga', 'East Champaran (Motihari)', 'Gaya', 'Gopalganj', 'Jamui',
        'Jehanabad', 'Kaimur (Bhabua)', 'Katihar', 'Khagaria', 'Kishanganj', 'Lakhisarai',
        'Madhepura', 'Madhubani', 'Munger', 'Muzaffarpur', 'Nalanda', 'Nawada', 'Patna',
        'Purnia', 'Rohtas', 'Saharsa', 'Samastipur', 'Saran (Chhapra)', 'Sheikhpura',
        'Sheohar', 'Sitamarhi', 'Siwan', 'Supaul', 'Vaishali (Hajipur)', 'West Champaran (Bettiah)',
      ],
      Chhattisgarh: [
        'Balod', 'Baloda Bazar', 'Bastar', 'Bilaspur', 'Dantewada', 'Dhamtari', 'Durg',
        'Janjgir-Champa', 'Jashpur', 'Korba', 'Koriya', 'Mahasamund', 'Raigarh', 'Raipur', 'Rajnandgaon', 'Surguja',
      ],
      Goa: ['North Goa', 'South Goa'],
      Gujarat: [
        'Ahmedabad', 'Amreli', 'Anand', 'Banaskantha', 'Bharuch', 'Bhavnagar', 'Dahod',
        'Gandhinagar', 'Jamnagar', 'Junagadh', 'Kachchh', 'Kheda', 'Mehsana', 'Navsari',
        'Panchmahal', 'Patan', 'Porbandar', 'Rajkot', 'Sabarkantha', 'Surat', 'Surendranagar', 'Vadodara', 'Valsad',
      ],
      Haryana: [
        'Ambala', 'Bhiwani', 'Faridabad', 'Fatehabad', 'Gurugram', 'Hisar', 'Jhajjar',
        'Jind', 'Kaithal', 'Karnal', 'Kurukshetra', 'Mahendragarh', 'Nuh', 'Palwal',
        'Panchkula', 'Panipat', 'Rewari', 'Rohtak', 'Sirsa', 'Sonipat', 'Yamunanagar',
      ],
      'Himachal Pradesh': [
        'Bilaspur', 'Chamba', 'Hamirpur', 'Kangra', 'Kinnaur', 'Kullu', 'Lahaul and Spiti',
        'Mandi', 'Shimla', 'Sirmaur', 'Solan', 'Una',
      ],
      Jharkhand: [
        'Bokaro', 'Chatra', 'Deoghar', 'Dhanbad', 'Dumka', 'East Singhbhum (Jamshedpur)',
        'Garhwa', 'Giridih', 'Godda', 'Gumla', 'Hazaribagh', 'Jamtara', 'Khunti', 'Koderma',
        'Latehar', 'Lohardaga', 'Pakur', 'Palamu', 'Ramgarh', 'Ranchi', 'Sahibganj', 'Seraikela-Kharsawan', 'Simdega', 'West Singhbhum',
      ],
      Karnataka: [
        'Bagalkot', 'Ballari', 'Belagavi', 'Bengaluru Rural', 'Bengaluru Urban', 'Bidar',
        'Chikkamagaluru', 'Chitradurga', 'Dakshina Kannada', 'Davanagere', 'Dharwad',
        'Hassan', 'Kalaburagi', 'Kolar', 'Mandya', 'Mysuru', 'Raichur', 'Shivamogga', 'Tumakuru', 'Udupi', 'Vijayapura',
      ],
      Kerala: [
        'Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Kollam', 'Kottayam',
        'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta', 'Thiruvananthapuram', 'Thrissur', 'Wayanad',
      ],
      'Madhya Pradesh': [
        'Balaghat', 'Betul', 'Bhind', 'Bhopal', 'Chhatarpur', 'Chhindwara', 'Damoh',
        'Dewas', 'Dhar', 'Guna', 'Gwalior', 'Hoshangabad (Narmadapuram)', 'Indore', 'Jabalpur',
        'Katni', 'Khandwa', 'Khargone', 'Mandsaur', 'Morena', 'Ratlam', 'Rewa', 'Sagar', 'Satna', 'Sehore', 'Ujjain', 'Vidisha',
      ],
      Maharashtra: [
        'Ahmednagar', 'Akola', 'Amravati', 'Aurangabad (Chhatrapati Sambhajinagar)', 'Beed',
        'Bhandara', 'Buldhana', 'Chandrapur', 'Dhule', 'Jalgaon', 'Jalna', 'Kolhapur',
        'Latur', 'Mumbai City', 'Mumbai Suburban', 'Nagpur', 'Nanded', 'Nashik', 'Palghar',
        'Parbhani', 'Pune', 'Raigad', 'Ratnagiri', 'Sangli', 'Satara', 'Solapur', 'Thane', 'Wardha', 'Yavatmal',
      ],
      Manipur: ['Bishnupur', 'Chandel', 'Churachandpur', 'Imphal East', 'Imphal West', 'Senapati', 'Tamenglong', 'Thoubal', 'Ukhrul'],
      Meghalaya: ['East Garo Hills', 'East Jaintia Hills', 'East Khasi Hills', 'Ri-Bhoi', 'West Garo Hills', 'West Khasi Hills'],
      Mizoram: ['Aizawl', 'Champhai', 'Kolasib', 'Lawngtlai', 'Lunglei', 'Mamit', 'Saiha', 'Serchhip'],
      Nagaland: ['Dimapur', 'Kiphire', 'Kohima', 'Mokokchung', 'Mon', 'Phek', 'Tuensang', 'Wokha', 'Zunheboto'],
      Odisha: [
        'Angul', 'Balasore', 'Bargarh', 'Bhadrak', 'Bolangir', 'Cuttack', 'Dhenkanal',
        'Ganjam', 'Jagatsinghpur', 'Jajpur', 'Jharsuguda', 'Kalahandi', 'Kendrapara',
        'Keonjhar', 'Khordha', 'Koraput', 'Mayurbhanj', 'Puri', 'Sambalpur', 'Sundargarh',
      ],
      Punjab: [
        'Amritsar', 'Barnala', 'Bathinda', 'Faridkot', 'Fatehgarh Sahib', 'Fazilka',
        'Ferozepur', 'Gurdaspur', 'Hoshiarpur', 'Jalandhar', 'Kapurthala', 'Ludhiana',
        'Mansa', 'Moga', 'Mohali (SAS Nagar)', 'Muktsar', 'Pathankot', 'Patiala', 'Rupnagar', 'Sangrur', 'Tarn Taran',
      ],
      Rajasthan: [
        'Ajmer', 'Alwar', 'Banswara', 'Barmer', 'Bharatpur', 'Bhilwara', 'Bikaner', 'Bundi',
        'Chittorgarh', 'Churu', 'Dausa', 'Dholpur', 'Hanumangarh', 'Jaipur', 'Jaisalmer',
        'Jalore', 'Jhalawar', 'Jhunjhunu', 'Jodhpur', 'Kota', 'Nagaur', 'Pali', 'Sikar', 'Sirohi', 'Sri Ganganagar', 'Tonk', 'Udaipur',
      ],
      Sikkim: ['East Sikkim (Gangtok)', 'North Sikkim (Mangan)', 'South Sikkim (Namchi)', 'West Sikkim (Gyalshing)'],
      'Tamil Nadu': [
        'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri',
        'Dindigul', 'Erode', 'Kanchipuram', 'Kanyakumari', 'Karur', 'Krishnagiri', 'Madurai',
        'Nagapattinam', 'Namakkal', 'Salem', 'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli', 'Tiruppur', 'Vellore', 'Villupuram',
      ],
      Telangana: [
        'Adilabad', 'Bhadradri Kothagudem', 'Hyderabad', 'Karimnagar', 'Khammam',
        'Mahabubnagar', 'Medak', 'Nalgonda', 'Nizamabad', 'Rangareddy', 'Sangareddy', 'Siddipet', 'Suryapet', 'Warangal',
      ],
      Tripura: ['Dhalai', 'Gomati', 'Khowai', 'North Tripura', 'Sepahijala', 'South Tripura', 'Unakoti', 'West Tripura'],
      'Uttar Pradesh': [
        'Agra', 'Aligarh', 'Amethi', 'Ayodhya', 'Azamgarh', 'Ballia', 'Banda', 'Barabanki',
        'Bareilly', 'Basti', 'Bijnor', 'Budaun', 'Bulandshahr', 'Deoria', 'Etawah',
        'Fatehpur', 'Firozabad', 'Gautam Buddha Nagar (Noida)', 'Ghaziabad', 'Ghazipur',
        'Gonda', 'Gorakhpur', 'Hardoi', 'Jaunpur', 'Jhansi', 'Kannauj', 'Kanpur Nagar',
        'Lakhimpur Kheri', 'Lucknow', 'Mathura', 'Meerut', 'Mirzapur', 'Moradabad',
        'Muzaffarnagar', 'Pratapgarh', 'Prayagraj', 'Raebareli', 'Saharanpur', 'Shahjahanpur', 'Sitapur', 'Sultanpur', 'Unnao', 'Varanasi',
      ],
      Uttarakhand: [
        'Almora', 'Bageshwar', 'Chamoli', 'Champawat', 'Dehradun', 'Haridwar',
        'Nainital', 'Pauri Garhwal', 'Pithoragarh', 'Rudraprayag', 'Tehri Garhwal', 'Udham Singh Nagar', 'Uttarkashi',
      ],
      'West Bengal': [
        'Alipurduar', 'Bankura', 'Birbhum', 'Cooch Behar', 'Dakshin Dinajpur', 'Darjeeling',
        'Hooghly', 'Howrah', 'Jalpaiguri', 'Jhargram', 'Kalimpong', 'Kolkata', 'Malda',
        'Murshidabad', 'Nadia', 'North 24 Parganas', 'Paschim Bardhaman', 'Paschim Medinipur',
        'Purba Bardhaman', 'Purba Medinipur', 'Purulia', 'South 24 Parganas', 'Uttar Dinajpur',
      ],
      'Andaman and Nicobar Islands': ['Nicobar', 'North and Middle Andaman', 'South Andaman'],
      Chandigarh: ['Chandigarh'],
      'Dadra and Nagar Haveli and Daman and Diu': ['Dadra and Nagar Haveli', 'Daman', 'Diu'],
      Delhi: ['Central Delhi', 'East Delhi', 'New Delhi', 'North Delhi', 'North East Delhi', 'North West Delhi', 'Shahdara', 'South Delhi', 'South East Delhi', 'South West Delhi', 'West Delhi'],
      'Jammu and Kashmir': ['Anantnag', 'Baramulla', 'Budgam', 'Doda', 'Jammu', 'Kathua', 'Kupwara', 'Pulwama', 'Rajouri', 'Samba', 'Srinagar', 'Udhampur'],
      Ladakh: ['Kargil', 'Leh'],
      Lakshadweep: ['Lakshadweep'],
      Puducherry: ['Karaikal', 'Mahe', 'Puducherry', 'Yanam'],
    },
  },
  Nepal: {
    name: 'Nepal',
    dialCode: '+977',
    states: {
      'Koshi Province': ['Bhojpur', 'Dhankuta', 'Ilam', 'Jhapa', 'Morang', 'Sunsari', 'Udayapur'],
      'Madhesh Province': ['Bara', 'Dhanusha', 'Mahottari', 'Parsa', 'Rautahat', 'Saptari', 'Sarlahi', 'Siraha'],
      'Bagmati Province': ['Bhaktapur', 'Chitwan', 'Dhading', 'Kathmandu', 'Kavrepalanchok', 'Lalitpur', 'Makwanpur'],
      'Gandaki Province': ['Baglung', 'Gorkha', 'Kaski', 'Lamjung', 'Nawalpur', 'Syangja', 'Tanahun'],
      'Lumbini Province': ['Banke', 'Bardiya', 'Dang', 'Kapilvastu', 'Nawalparasi', 'Palpa', 'Rupandehi'],
      'Karnali Province': ['Dailekh', 'Jumla', 'Salyan', 'Surkhet'],
      'Sudurpashchim Province': ['Baitadi', 'Dadeldhura', 'Doti', 'Kailali', 'Kanchanpur'],
    },
  },
  Bangladesh: {
    name: 'Bangladesh',
    dialCode: '+880',
    states: {
      Dhaka: ['Dhaka', 'Faridpur', 'Gazipur', 'Manikganj', 'Narayanganj', 'Tangail'],
      Chattogram: ['Bandarban', 'Chattogram', 'Comilla', 'Cox’s Bazar', 'Feni', 'Noakhali'],
      Rajshahi: ['Bogra', 'Joypurhat', 'Naogaon', 'Natore', 'Pabna', 'Rajshahi'],
      Khulna: ['Bagerhat', 'Jessore', 'Jhenaidah', 'Khulna', 'Kushtia', 'Satkhira'],
      Sylhet: ['Habiganj', 'Moulvibazar', 'Sunamganj', 'Sylhet'],
      Rangpur: ['Dinajpur', 'Gaibandha', 'Kurigram', 'Lalmonirhat', 'Rangpur'],
      Barishal: ['Barishal', 'Bhola', 'Patuakhali', 'Pirojpur'],
      Mymensingh: ['Jamalpur', 'Mymensingh', 'Netrokona', 'Sherpur'],
    },
  },
  'United States': {
    name: 'United States',
    dialCode: '+1',
    states: {
      California: ['Fresno', 'Kern', 'Los Angeles', 'Sacramento', 'San Diego', 'San Joaquin', 'Tulare'],
      Texas: ['Bexar', 'Dallas', 'Harris', 'Hidalgo', 'Lubbock', 'Travis'],
      Iowa: ['Des Moines', 'Polk', 'Story', 'Woodbury'],
      Illinois: ['Champaign', 'Cook', 'McLean', 'Sangamon'],
      Florida: ['Broward', 'Hillsborough', 'Miami-Dade', 'Orange', 'Palm Beach'],
      'New York': ['Albany', 'Erie', 'Monroe', 'New York', 'Suffolk'],
      Kansas: ['Douglas', 'Johnson', 'Sedgwick', 'Shawnee'],
      Nebraska: ['Douglas', 'Lancaster', 'Scotts Bluff'],
      Washington: ['King', 'Pierce', 'Spokane', 'Yakima'],
    },
  },
  'United Kingdom': {
    name: 'United Kingdom',
    dialCode: '+44',
    states: {
      England: ['Cambridgeshire', 'Devon', 'Kent', 'Lincolnshire', 'Norfolk', 'Somerset', 'Yorkshire'],
      Scotland: ['Aberdeenshire', 'Fife', 'Highland', 'Perth and Kinross'],
      Wales: ['Carmarthenshire', 'Ceredigion', 'Gwynedd', 'Powys'],
      'Northern Ireland': ['Antrim', 'Armagh', 'Down', 'Fermanagh', 'Londonderry', 'Tyrone'],
    },
  },
  Canada: {
    name: 'Canada',
    dialCode: '+1',
    states: {
      Ontario: ['Essex', 'Kent', 'Ottawa', 'Peel', 'Simcoe', 'Toronto', 'Waterloo'],
      Saskatchewan: ['Prince Albert', 'Regina', 'Saskatoon', 'Swift Current'],
      Alberta: ['Calgary', 'Edmonton', 'Lethbridge', 'Red Deer'],
      'British Columbia': ['Abbotsford', 'Fraser Valley', 'Kamloops', 'Kelowna', 'Vancouver'],
      Quebec: ['Laval', 'Montreal', 'Quebec City', 'Sherbrooke'],
      Manitoba: ['Brandon', 'Portage la Prairie', 'Winnipeg'],
    },
  },
  Australia: {
    name: 'Australia',
    dialCode: '+61',
    states: {
      'New South Wales': ['Central West', 'Hunter', 'Riverina', 'Sydney', 'Tamworth'],
      Victoria: ['Ballarat', 'Bendigo', 'Geelong', 'Gippsland', 'Melbourne', 'Shepparton'],
      Queensland: ['Brisbane', 'Cairns', 'Darling Downs', 'Mackay', 'Toowoomba', 'Townsville'],
      'South Australia': ['Adelaide', 'Barossa', 'Mount Gambier', 'Riverland'],
      'Western Australia': ['Albany', 'Bunbury', 'Geraldton', 'Perth'],
    },
  },
  'United Arab Emirates': {
    name: 'United Arab Emirates',
    dialCode: '+971',
    states: {
      'Abu Dhabi': ['Abu Dhabi', 'Al Ain', 'Al Dhafra'],
      Dubai: ['Dubai', 'Hatta'],
      Sharjah: ['Al Dhaid', 'Khor Fakkan', 'Sharjah'],
      Ajman: ['Ajman', 'Masfout'],
      'Ras Al Khaimah': ['Al Rams', 'Ras Al Khaimah'],
      Fujairah: ['Dibba Al-Fujairah', 'Fujairah'],
      'Umm Al Quwain': ['Umm Al Quwain'],
    },
  },
  'Sri Lanka': {
    name: 'Sri Lanka',
    dialCode: '+94',
    states: {
      Western: ['Colombo', 'Gampaha', 'Kalutara'],
      Central: ['Kandy', 'Matale', 'Nuwara Eliya'],
      Southern: ['Galle', 'Hambantota', 'Matara'],
      Northern: ['Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya'],
      Eastern: ['Ampara', 'Batticaloa', 'Trincomalee'],
      'North Western': ['Kurunegala', 'Puttalam'],
      'North Central': ['Anuradhapura', 'Polonnaruwa'],
      Uva: ['Badulla', 'Monaragala'],
      Sabaragamuwa: ['Kegalle', 'Ratnapura'],
    },
  },
  Bhutan: {
    name: 'Bhutan',
    dialCode: '+975',
    states: {
      Western: ['Paro', 'Punakha', 'Thimphu', 'Wangdue Phodrang'],
      Central: ['Bumthang', 'Trongsa', 'Zhemgang'],
      Southern: ['Chhukha', 'Samtse', 'Sarpang'],
      Eastern: ['Mongar', 'Trashigang', 'Trashiyangtse'],
    },
  },
};

export const COUNTRIES = Object.keys(LOCATIONS_BY_COUNTRY);
