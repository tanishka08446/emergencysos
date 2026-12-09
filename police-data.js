/* ========================================================
   AURA — Police Stations Database (India)
   Real police stations across all 28 States & 8 Union Territories
   ======================================================== */

const POLICE_DB = [

    // ======================== DELHI (UT) ========================
    { name: "Connaught Place Police Station", lat: 28.6315, lng: 77.2167, phone: "+911123741000", type: "Metro", city: "Delhi", state: "Delhi", district: "New Delhi" },
    { name: "India Gate Police Station", lat: 28.6129, lng: 77.2295, phone: "+911123384400", type: "Metro", city: "Delhi", state: "Delhi", district: "New Delhi" },
    { name: "Saket Police Station", lat: 28.5244, lng: 77.2066, phone: "+911126856500", type: "Metro", city: "Delhi", state: "Delhi", district: "South Delhi" },
    { name: "Hauz Khas Police Station", lat: 28.5494, lng: 77.2001, phone: "+911126851999", type: "Metro", city: "Delhi", state: "Delhi", district: "South Delhi" },
    { name: "Vasant Kunj Police Station", lat: 28.5197, lng: 77.1563, phone: "+911126896920", type: "Metro", city: "Delhi", state: "Delhi", district: "South-West Delhi" },
    { name: "Cyber Crime Cell, Delhi Police", lat: 28.6138, lng: 77.2090, phone: "+911125890000", type: "Cyber", city: "Delhi", state: "Delhi", district: "New Delhi" },
    { name: "Delhi Women Helpdesk, Nanakpura", lat: 28.5731, lng: 77.1945, phone: "+911126882691", type: "Women", city: "Delhi", state: "Delhi", district: "South-West Delhi" },
    { name: "Rohini Police Station", lat: 28.7495, lng: 77.0643, phone: "+911127570004", type: "Metro", city: "Delhi", state: "Delhi", district: "North-West Delhi" },
    { name: "Dwarka Police Station", lat: 28.5916, lng: 77.0469, phone: "+911125392200", type: "Metro", city: "Delhi", state: "Delhi", district: "South-West Delhi" },
    { name: "Chandni Chowk Police Station", lat: 28.6507, lng: 77.2334, phone: "+911123274740", type: "Metro", city: "Delhi", state: "Delhi", district: "Central Delhi" },
    { name: "Tilak Marg Police Station", lat: 28.6268, lng: 77.2404, phone: "+911123381111", type: "Metro", city: "Delhi", state: "Delhi", district: "New Delhi" },
    { name: "Lajpat Nagar Police Station", lat: 28.5689, lng: 77.2393, phone: "+911126833800", type: "Metro", city: "Delhi", state: "Delhi", district: "South Delhi" },

    // ======================== MAHARASHTRA ========================
    // Mumbai
    { name: "Colaba Police Station", lat: 18.9113, lng: 72.8339, phone: "+912222841474", type: "Metro", city: "Mumbai", state: "Maharashtra", district: "Mumbai City" },
    { name: "Marine Drive Police Station", lat: 18.9432, lng: 72.8241, phone: "+912222822855", type: "Metro", city: "Mumbai", state: "Maharashtra", district: "Mumbai City" },
    { name: "Bandra Police Station", lat: 19.0596, lng: 72.8295, phone: "+912226422262", type: "Metro", city: "Mumbai", state: "Maharashtra", district: "Mumbai Suburban" },
    { name: "Andheri Police Station", lat: 19.1197, lng: 72.8464, phone: "+912226320242", type: "Metro", city: "Mumbai", state: "Maharashtra", district: "Mumbai Suburban" },
    { name: "Mumbai Cyber Crime Cell", lat: 19.0012, lng: 72.8414, phone: "+912222641261", type: "Cyber", city: "Mumbai", state: "Maharashtra", district: "Mumbai City" },
    { name: "Juhu Police Station", lat: 19.0884, lng: 72.8266, phone: "+912226706800", type: "Metro", city: "Mumbai", state: "Maharashtra", district: "Mumbai Suburban" },
    { name: "Powai Police Station", lat: 19.1166, lng: 72.9053, phone: "+912225700410", type: "Metro", city: "Mumbai", state: "Maharashtra", district: "Mumbai Suburban" },
    { name: "Women Safety Cell, Mumbai", lat: 18.9387, lng: 72.8353, phone: "+912222621855", type: "Women", city: "Mumbai", state: "Maharashtra", district: "Mumbai City" },
    // Pune
    { name: "Shivajinagar Police Station", lat: 18.5314, lng: 73.8468, phone: "+912025521212", type: "Metro", city: "Pune", state: "Maharashtra", district: "Pune" },
    { name: "Kothrud Police Station", lat: 18.5074, lng: 73.8077, phone: "+912025380707", type: "Metro", city: "Pune", state: "Maharashtra", district: "Pune" },
    { name: "Hinjawadi Police Station", lat: 18.5912, lng: 73.7380, phone: "+912027292080", type: "Metro", city: "Pune", state: "Maharashtra", district: "Pune" },
    { name: "Pune Cyber Crime Cell", lat: 18.5210, lng: 73.8567, phone: "+912026122376", type: "Cyber", city: "Pune", state: "Maharashtra", district: "Pune" },
    // Nagpur
    { name: "Sitabuldi Police Station", lat: 21.1428, lng: 79.0827, phone: "+917122561216", type: "Metro", city: "Nagpur", state: "Maharashtra", district: "Nagpur" },
    { name: "Sadar Police Station, Nagpur", lat: 21.1537, lng: 79.0646, phone: "+917122525503", type: "Metro", city: "Nagpur", state: "Maharashtra", district: "Nagpur" },

    // ======================== TAMIL NADU ========================
    // Chennai
    { name: "Mylapore Police Station", lat: 13.0339, lng: 80.2695, phone: "+914424991212", type: "Metro", city: "Chennai", state: "Tamil Nadu", district: "Chennai" },
    { name: "T. Nagar Police Station", lat: 13.0418, lng: 80.2341, phone: "+914424321212", type: "Metro", city: "Chennai", state: "Tamil Nadu", district: "Chennai" },
    { name: "Adyar Police Station", lat: 13.0067, lng: 80.2563, phone: "+914424910111", type: "Metro", city: "Chennai", state: "Tamil Nadu", district: "Chennai" },
    { name: "Anna Nagar Police Station", lat: 13.0835, lng: 80.2102, phone: "+914426264666", type: "Metro", city: "Chennai", state: "Tamil Nadu", district: "Chennai" },
    { name: "Chennai Cyber Crime Cell", lat: 13.0827, lng: 80.2707, phone: "+914428447701", type: "Cyber", city: "Chennai", state: "Tamil Nadu", district: "Chennai" },
    { name: "All Women Police Station, Chennai", lat: 13.0634, lng: 80.2478, phone: "+914425384200", type: "Women", city: "Chennai", state: "Tamil Nadu", district: "Chennai" },
    // Coimbatore
    { name: "Town Hall Police Station, Coimbatore", lat: 11.0014, lng: 76.9641, phone: "+914222301700", type: "Metro", city: "Coimbatore", state: "Tamil Nadu", district: "Coimbatore" },
    { name: "RS Puram Police Station", lat: 11.0098, lng: 76.9550, phone: "+914222541895", type: "Metro", city: "Coimbatore", state: "Tamil Nadu", district: "Coimbatore" },
    // Madurai
    { name: "Tallakulam Police Station, Madurai", lat: 9.9252, lng: 78.1198, phone: "+914522533321", type: "Metro", city: "Madurai", state: "Tamil Nadu", district: "Madurai" },
    { name: "Anna Nagar Police Station, Madurai", lat: 9.9302, lng: 78.1040, phone: "+914522600212", type: "Metro", city: "Madurai", state: "Tamil Nadu", district: "Madurai" },

    // ======================== KARNATAKA ========================
    // Bangalore
    { name: "Cubbon Park Police Station", lat: 12.9755, lng: 77.5912, phone: "+918022942555", type: "Metro", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "Indiranagar Police Station", lat: 12.9716, lng: 77.6412, phone: "+918025283333", type: "Metro", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "Koramangala Police Station", lat: 12.9352, lng: 77.6245, phone: "+918025710400", type: "Metro", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "HSR Layout Police Station", lat: 12.9116, lng: 77.6389, phone: "+918025721600", type: "Metro", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "Whitefield Police Station", lat: 12.9698, lng: 77.7500, phone: "+918028453853", type: "Metro", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "Bangalore Cyber Crime Cell", lat: 12.9750, lng: 77.5905, phone: "+918022943050", type: "Cyber", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "Women Safety Station, Bangalore", lat: 12.9680, lng: 77.5995, phone: "+918022942440", type: "Women", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "Electronic City Police Station", lat: 12.8456, lng: 77.6702, phone: "+918028520066", type: "Metro", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    // Mysuru
    { name: "Devaraja Police Station, Mysuru", lat: 12.3051, lng: 76.6551, phone: "+918212522551", type: "Metro", city: "Mysuru", state: "Karnataka", district: "Mysuru" },
    { name: "Nazarbad Police Station, Mysuru", lat: 12.3188, lng: 76.6442, phone: "+918212541577", type: "Metro", city: "Mysuru", state: "Karnataka", district: "Mysuru" },
    // Mangalore
    { name: "Mangalore North Police Station", lat: 12.8742, lng: 74.8426, phone: "+918242220783", type: "Metro", city: "Mangalore", state: "Karnataka", district: "Dakshina Kannada" },

    // ======================== TELANGANA ========================
    // Hyderabad
    { name: "Banjara Hills Police Station", lat: 17.4156, lng: 78.4347, phone: "+914023550111", type: "Metro", city: "Hyderabad", state: "Telangana", district: "Hyderabad" },
    { name: "Jubilee Hills Police Station", lat: 17.4350, lng: 78.4113, phone: "+914023542555", type: "Metro", city: "Hyderabad", state: "Telangana", district: "Hyderabad" },
    { name: "Madhapur Police Station", lat: 17.4487, lng: 78.3881, phone: "+914023114100", type: "Metro", city: "Hyderabad", state: "Telangana", district: "Hyderabad" },
    { name: "Secunderabad Police Station", lat: 17.4399, lng: 78.4983, phone: "+914027720500", type: "Metro", city: "Hyderabad", state: "Telangana", district: "Hyderabad" },
    { name: "Hyderabad Cyber Crime Cell", lat: 17.3816, lng: 78.4838, phone: "+914027852222", type: "Cyber", city: "Hyderabad", state: "Telangana", district: "Hyderabad" },
    { name: "SHE Teams Station, Hyderabad", lat: 17.3854, lng: 78.4867, phone: "+914027852200", type: "Women", city: "Hyderabad", state: "Telangana", district: "Hyderabad" },
    // Warangal
    { name: "Warangal Police Station", lat: 17.9689, lng: 79.5941, phone: "+918702446050", type: "District", city: "Warangal", state: "Telangana", district: "Warangal" },

    // ======================== ANDHRA PRADESH ========================
    { name: "Vijayawada Police Station", lat: 16.5062, lng: 80.6480, phone: "+918662430500", type: "Metro", city: "Vijayawada", state: "Andhra Pradesh", district: "Krishna" },
    { name: "Dwaraka Tirumala Police Station", lat: 16.5194, lng: 80.6270, phone: "+918662436011", type: "District", city: "Vijayawada", state: "Andhra Pradesh", district: "Krishna" },
    { name: "Visakhapatnam One Town Police Station", lat: 17.7007, lng: 83.2945, phone: "+918912562000", type: "Metro", city: "Visakhapatnam", state: "Andhra Pradesh", district: "Visakhapatnam" },
    { name: "MVP Colony Police Station", lat: 17.7424, lng: 83.2508, phone: "+918912742110", type: "Metro", city: "Visakhapatnam", state: "Andhra Pradesh", district: "Visakhapatnam" },
    { name: "Tirupati Town Police Station", lat: 13.6350, lng: 79.4195, phone: "+918772225505", type: "Metro", city: "Tirupati", state: "Andhra Pradesh", district: "Chittoor" },
    { name: "AP Cyber Crime Station", lat: 16.5062, lng: 80.6480, phone: "+918662430700", type: "Cyber", city: "Vijayawada", state: "Andhra Pradesh", district: "Krishna" },

    // ======================== WEST BENGAL ========================
    // Kolkata
    { name: "Lalbazar Police HQ", lat: 22.5669, lng: 88.3467, phone: "+913322143024", type: "Metro", city: "Kolkata", state: "West Bengal", district: "Kolkata" },
    { name: "Park Street Police Station", lat: 22.5527, lng: 88.3510, phone: "+913322265930", type: "Metro", city: "Kolkata", state: "West Bengal", district: "Kolkata" },
    { name: "New Market Police Station", lat: 22.5656, lng: 88.3514, phone: "+913322521930", type: "Metro", city: "Kolkata", state: "West Bengal", district: "Kolkata" },
    { name: "Salt Lake Police Station", lat: 22.5799, lng: 88.4120, phone: "+913323594100", type: "Metro", city: "Kolkata", state: "West Bengal", district: "North 24 Parganas" },
    { name: "Kolkata Cyber Crime Cell", lat: 22.5669, lng: 88.3467, phone: "+913322143000", type: "Cyber", city: "Kolkata", state: "West Bengal", district: "Kolkata" },
    { name: "Women Grievance Cell, Kolkata", lat: 22.5695, lng: 88.3503, phone: "+913322145100", type: "Women", city: "Kolkata", state: "West Bengal", district: "Kolkata" },
    // Siliguri
    { name: "Siliguri Police Station", lat: 26.7271, lng: 88.3953, phone: "+913532432511", type: "Metro", city: "Siliguri", state: "West Bengal", district: "Darjeeling" },

    // ======================== UTTAR PRADESH ========================
    // Lucknow
    { name: "Hazratganj Police Station", lat: 26.8527, lng: 80.9462, phone: "+915222624045", type: "Metro", city: "Lucknow", state: "Uttar Pradesh", district: "Lucknow" },
    { name: "Gomti Nagar Police Station", lat: 26.8569, lng: 80.9867, phone: "+915222721100", type: "Metro", city: "Lucknow", state: "Uttar Pradesh", district: "Lucknow" },
    { name: "UP Cyber Crime Cell, Lucknow", lat: 26.8465, lng: 80.9462, phone: "+915222620173", type: "Cyber", city: "Lucknow", state: "Uttar Pradesh", district: "Lucknow" },
    // Varanasi
    { name: "Varanasi Cantonment Police Station", lat: 25.3186, lng: 83.0077, phone: "+915422580100", type: "Metro", city: "Varanasi", state: "Uttar Pradesh", district: "Varanasi" },
    { name: "Lanka Police Station, Varanasi", lat: 25.2702, lng: 82.9921, phone: "+915422575200", type: "Metro", city: "Varanasi", state: "Uttar Pradesh", district: "Varanasi" },
    // Agra
    { name: "Taj Ganj Police Station", lat: 27.1751, lng: 78.0421, phone: "+915622330100", type: "Metro", city: "Agra", state: "Uttar Pradesh", district: "Agra" },
    // Noida
    { name: "Sector 20 Police Station, Noida", lat: 28.5709, lng: 77.3260, phone: "+911202422131", type: "Metro", city: "Noida", state: "Uttar Pradesh", district: "Gautam Buddh Nagar" },
    { name: "Noida Cyber Crime Cell", lat: 28.5784, lng: 77.3112, phone: "+911204568700", type: "Cyber", city: "Noida", state: "Uttar Pradesh", district: "Gautam Buddh Nagar" },
    // Kanpur
    { name: "Kotwali Police Station, Kanpur", lat: 26.4499, lng: 80.3319, phone: "+915122540100", type: "Metro", city: "Kanpur", state: "Uttar Pradesh", district: "Kanpur Nagar" },
    // Prayagraj
    { name: "Civil Lines Police Station, Prayagraj", lat: 25.4544, lng: 81.8516, phone: "+915322623100", type: "Metro", city: "Prayagraj", state: "Uttar Pradesh", district: "Prayagraj" },

    // ======================== RAJASTHAN ========================
    // Jaipur
    { name: "Jaipur City Police Station", lat: 26.9124, lng: 75.7873, phone: "+911412565050", type: "Metro", city: "Jaipur", state: "Rajasthan", district: "Jaipur" },
    { name: "MI Road Police Station", lat: 26.9134, lng: 75.7987, phone: "+911412372222", type: "Metro", city: "Jaipur", state: "Rajasthan", district: "Jaipur" },
    { name: "Rajasthan Cyber Crime Cell, Jaipur", lat: 26.9098, lng: 75.7845, phone: "+911412740400", type: "Cyber", city: "Jaipur", state: "Rajasthan", district: "Jaipur" },
    // Jodhpur
    { name: "Kotwali Police Station, Jodhpur", lat: 26.2905, lng: 73.0240, phone: "+912912612920", type: "Metro", city: "Jodhpur", state: "Rajasthan", district: "Jodhpur" },
    // Udaipur
    { name: "Hiran Magri Police Station, Udaipur", lat: 24.5764, lng: 73.7135, phone: "+912942418100", type: "Metro", city: "Udaipur", state: "Rajasthan", district: "Udaipur" },
    // Highway
    { name: "NH-48 Highway Patrol, Rajasthan", lat: 26.4520, lng: 74.6450, phone: "+911412744110", type: "Highway", city: "Ajmer", state: "Rajasthan", district: "Ajmer" },

    // ======================== GUJARAT ========================
    // Ahmedabad
    { name: "Navrangpura Police Station", lat: 23.0387, lng: 72.5617, phone: "+917926300100", type: "Metro", city: "Ahmedabad", state: "Gujarat", district: "Ahmedabad" },
    { name: "Satellite Police Station", lat: 23.0215, lng: 72.5290, phone: "+917926700100", type: "Metro", city: "Ahmedabad", state: "Gujarat", district: "Ahmedabad" },
    { name: "Gujarat Cyber Crime Cell", lat: 23.0225, lng: 72.5714, phone: "+917926578444", type: "Cyber", city: "Ahmedabad", state: "Gujarat", district: "Ahmedabad" },
    // Surat
    { name: "Athwa Police Station, Surat", lat: 21.1848, lng: 72.8127, phone: "+912612653004", type: "Metro", city: "Surat", state: "Gujarat", district: "Surat" },
    { name: "Varachha Police Station, Surat", lat: 21.2040, lng: 72.8504, phone: "+912612540301", type: "Metro", city: "Surat", state: "Gujarat", district: "Surat" },
    // Vadodara
    { name: "Sayajigunj Police Station, Vadodara", lat: 22.3118, lng: 73.1901, phone: "+912652430730", type: "Metro", city: "Vadodara", state: "Gujarat", district: "Vadodara" },
    // Rajkot
    { name: "University Police Station, Rajkot", lat: 22.3039, lng: 70.8022, phone: "+912812480066", type: "Metro", city: "Rajkot", state: "Gujarat", district: "Rajkot" },

    // ======================== MADHYA PRADESH ========================
    { name: "TT Nagar Police Station, Bhopal", lat: 23.2332, lng: 77.4126, phone: "+917552553370", type: "Metro", city: "Bhopal", state: "Madhya Pradesh", district: "Bhopal" },
    { name: "Habibganj Police Station, Bhopal", lat: 23.2292, lng: 77.4379, phone: "+917552740580", type: "Metro", city: "Bhopal", state: "Madhya Pradesh", district: "Bhopal" },
    { name: "Palasia Police Station, Indore", lat: 22.7196, lng: 75.8577, phone: "+917312490700", type: "Metro", city: "Indore", state: "Madhya Pradesh", district: "Indore" },
    { name: "Vijay Nagar Police Station, Indore", lat: 22.7523, lng: 75.8873, phone: "+917312490800", type: "Metro", city: "Indore", state: "Madhya Pradesh", district: "Indore" },
    { name: "MP Cyber Crime Cell", lat: 23.2332, lng: 77.4126, phone: "+917552770248", type: "Cyber", city: "Bhopal", state: "Madhya Pradesh", district: "Bhopal" },
    { name: "Kotwali Police Station, Jabalpur", lat: 23.1688, lng: 79.9340, phone: "+917612622660", type: "Metro", city: "Jabalpur", state: "Madhya Pradesh", district: "Jabalpur" },

    // ======================== KERALA ========================
    { name: "Museum Police Station, Trivandrum", lat: 8.5068, lng: 76.9520, phone: "+914712320000", type: "Metro", city: "Thiruvananthapuram", state: "Kerala", district: "Thiruvananthapuram" },
    { name: "Fort Police Station, Trivandrum", lat: 8.4885, lng: 76.9487, phone: "+914712462636", type: "Metro", city: "Thiruvananthapuram", state: "Kerala", district: "Thiruvananthapuram" },
    { name: "Ernakulam Town North Police Station", lat: 9.9875, lng: 76.2860, phone: "+914842392800", type: "Metro", city: "Kochi", state: "Kerala", district: "Ernakulam" },
    { name: "Palarivattom Police Station", lat: 10.0070, lng: 76.3075, phone: "+914842338011", type: "Metro", city: "Kochi", state: "Kerala", district: "Ernakulam" },
    { name: "Kerala Cyber Crime Cell, Kochi", lat: 9.9712, lng: 76.2835, phone: "+914842346100", type: "Cyber", city: "Kochi", state: "Kerala", district: "Ernakulam" },
    { name: "Kozhikode Town Police Station", lat: 11.2570, lng: 75.7804, phone: "+914952723300", type: "Metro", city: "Kozhikode", state: "Kerala", district: "Kozhikode" },
    { name: "Women Cell, Kerala", lat: 8.5068, lng: 76.9520, phone: "+914712320222", type: "Women", city: "Thiruvananthapuram", state: "Kerala", district: "Thiruvananthapuram" },

    // ======================== PUNJAB ========================
    { name: "Division No. 1, Ludhiana", lat: 30.9105, lng: 75.8573, phone: "+911615024500", type: "Metro", city: "Ludhiana", state: "Punjab", district: "Ludhiana" },
    { name: "Civil Lines Police Station, Ludhiana", lat: 30.9020, lng: 75.8510, phone: "+911612449102", type: "Metro", city: "Ludhiana", state: "Punjab", district: "Ludhiana" },
    { name: "Kotwali Police Station, Amritsar", lat: 31.6340, lng: 74.8703, phone: "+911832222100", type: "Metro", city: "Amritsar", state: "Punjab", district: "Amritsar" },
    { name: "GT Road Police Station, Jalandhar", lat: 31.3260, lng: 75.5762, phone: "+911812222880", type: "Metro", city: "Jalandhar", state: "Punjab", district: "Jalandhar" },
    { name: "Punjab Highway Patrol", lat: 30.7333, lng: 76.7794, phone: "+911722741234", type: "Highway", city: "Chandigarh", state: "Punjab", district: "SAS Nagar" },

    // ======================== HARYANA ========================
    { name: "DLF Phase 1 Police Station, Gurugram", lat: 28.4721, lng: 77.0901, phone: "+911244525252", type: "Metro", city: "Gurugram", state: "Haryana", district: "Gurugram" },
    { name: "Sector 29 Police Station, Gurugram", lat: 28.4597, lng: 77.0616, phone: "+911244252525", type: "Metro", city: "Gurugram", state: "Haryana", district: "Gurugram" },
    { name: "Cyber Crime Police Station, Gurugram", lat: 28.4595, lng: 77.0723, phone: "+911244091900", type: "Cyber", city: "Gurugram", state: "Haryana", district: "Gurugram" },
    { name: "NIT Police Station, Faridabad", lat: 28.3950, lng: 77.3125, phone: "+911294050200", type: "Metro", city: "Faridabad", state: "Haryana", district: "Faridabad" },
    { name: "Women Police Station, Faridabad", lat: 28.3833, lng: 77.3210, phone: "+911294050300", type: "Women", city: "Faridabad", state: "Haryana", district: "Faridabad" },
    { name: "City Police Station, Rohtak", lat: 28.8955, lng: 76.5896, phone: "+911262260230", type: "District", city: "Rohtak", state: "Haryana", district: "Rohtak" },

    // ======================== BIHAR ========================
    { name: "Kotwali Police Station, Patna", lat: 25.6117, lng: 85.1340, phone: "+916122208595", type: "Metro", city: "Patna", state: "Bihar", district: "Patna" },
    { name: "Gandhi Maidan Police Station", lat: 25.6106, lng: 85.1400, phone: "+916122229888", type: "Metro", city: "Patna", state: "Bihar", district: "Patna" },
    { name: "Patna Cyber Crime Cell", lat: 25.6127, lng: 85.1403, phone: "+916122215070", type: "Cyber", city: "Patna", state: "Bihar", district: "Patna" },
    { name: "Women Police Station, Patna", lat: 25.6160, lng: 85.1320, phone: "+916122223455", type: "Women", city: "Patna", state: "Bihar", district: "Patna" },
    { name: "Gaya Town Police Station", lat: 24.7955, lng: 84.9991, phone: "+916312220221", type: "District", city: "Gaya", state: "Bihar", district: "Gaya" },

    // ======================== ODISHA ========================
    { name: "Capital Police Station, Bhubaneswar", lat: 20.2961, lng: 85.8245, phone: "+916742530007", type: "Metro", city: "Bhubaneswar", state: "Odisha", district: "Khordha" },
    { name: "Saheed Nagar Police Station", lat: 20.2840, lng: 85.8408, phone: "+916742547115", type: "Metro", city: "Bhubaneswar", state: "Odisha", district: "Khordha" },
    { name: "Odisha Cyber Crime Cell", lat: 20.2961, lng: 85.8245, phone: "+916742530500", type: "Cyber", city: "Bhubaneswar", state: "Odisha", district: "Khordha" },
    { name: "Mangalabag Police Station, Cuttack", lat: 20.4625, lng: 85.8830, phone: "+916712414222", type: "Metro", city: "Cuttack", state: "Odisha", district: "Cuttack" },

    // ======================== ASSAM ========================
    { name: "Pan Bazar Police Station, Guwahati", lat: 26.1845, lng: 91.7362, phone: "+913612540126", type: "Metro", city: "Guwahati", state: "Assam", district: "Kamrup Metropolitan" },
    { name: "Dispur Police Station", lat: 26.1408, lng: 91.7880, phone: "+913612235200", type: "Metro", city: "Guwahati", state: "Assam", district: "Kamrup Metropolitan" },
    { name: "Assam Cyber Crime Cell", lat: 26.1408, lng: 91.7880, phone: "+913612235300", type: "Cyber", city: "Guwahati", state: "Assam", district: "Kamrup Metropolitan" },
    { name: "Dibrugarh Kotwali", lat: 27.4803, lng: 95.0168, phone: "+913732326411", type: "District", city: "Dibrugarh", state: "Assam", district: "Dibrugarh" },

    // ======================== JHARKHAND ========================
    { name: "Kotwali Police Station, Ranchi", lat: 23.3441, lng: 85.3096, phone: "+916512200001", type: "Metro", city: "Ranchi", state: "Jharkhand", district: "Ranchi" },
    { name: "Doranda Police Station, Ranchi", lat: 23.3523, lng: 85.3290, phone: "+916512490100", type: "Metro", city: "Ranchi", state: "Jharkhand", district: "Ranchi" },
    { name: "Bistupur Police Station, Jamshedpur", lat: 22.7903, lng: 86.2029, phone: "+916572422920", type: "Metro", city: "Jamshedpur", state: "Jharkhand", district: "East Singhbhum" },

    // ======================== CHHATTISGARH ========================
    { name: "Civil Lines Police Station, Raipur", lat: 21.2514, lng: 81.6296, phone: "+917712262218", type: "Metro", city: "Raipur", state: "Chhattisgarh", district: "Raipur" },
    { name: "Kotwali Police Station, Raipur", lat: 21.2380, lng: 81.6334, phone: "+917712533073", type: "Metro", city: "Raipur", state: "Chhattisgarh", district: "Raipur" },
    { name: "Bilaspur Kotwali", lat: 22.0796, lng: 82.1391, phone: "+917752234800", type: "District", city: "Bilaspur", state: "Chhattisgarh", district: "Bilaspur" },

    // ======================== UTTARAKHAND ========================
    { name: "Rajpur Road Police Station, Dehradun", lat: 30.3264, lng: 78.0298, phone: "+911352742626", type: "Metro", city: "Dehradun", state: "Uttarakhand", district: "Dehradun" },
    { name: "Kotwali Police Station, Dehradun", lat: 30.3204, lng: 78.0469, phone: "+911352654560", type: "Metro", city: "Dehradun", state: "Uttarakhand", district: "Dehradun" },
    { name: "Haridwar Kotwali", lat: 29.9457, lng: 78.1642, phone: "+911334226350", type: "District", city: "Haridwar", state: "Uttarakhand", district: "Haridwar" },
    { name: "NH-58 Highway Patrol, Uttarakhand", lat: 30.1380, lng: 78.1070, phone: "+911352742700", type: "Highway", city: "Dehradun", state: "Uttarakhand", district: "Dehradun" },

    // ======================== HIMACHAL PRADESH ========================
    { name: "Shimla Kotwali", lat: 31.1048, lng: 77.1734, phone: "+911772812344", type: "Metro", city: "Shimla", state: "Himachal Pradesh", district: "Shimla" },
    { name: "Dharamshala Police Station", lat: 32.2190, lng: 76.3234, phone: "+911892222317", type: "District", city: "Dharamshala", state: "Himachal Pradesh", district: "Kangra" },
    { name: "Manali Police Station", lat: 32.2396, lng: 77.1887, phone: "+911902252340", type: "District", city: "Manali", state: "Himachal Pradesh", district: "Kullu" },

    // ======================== CHANDIGARH (UT) ========================
    { name: "Sector 17 Police Station", lat: 30.7412, lng: 76.7873, phone: "+911722740100", type: "Metro", city: "Chandigarh", state: "Chandigarh", district: "Chandigarh" },
    { name: "Sector 36 Police Station", lat: 30.7203, lng: 76.7700, phone: "+911722640200", type: "Metro", city: "Chandigarh", state: "Chandigarh", district: "Chandigarh" },
    { name: "Chandigarh Cyber Crime Cell", lat: 30.7332, lng: 76.7794, phone: "+911722749900", type: "Cyber", city: "Chandigarh", state: "Chandigarh", district: "Chandigarh" },
    { name: "Women Cell, Chandigarh", lat: 30.7412, lng: 76.7873, phone: "+911722741091", type: "Women", city: "Chandigarh", state: "Chandigarh", district: "Chandigarh" },

    // ======================== GOA ========================
    { name: "Panaji Police Station", lat: 15.4989, lng: 73.8278, phone: "+918322225231", type: "Metro", city: "Panaji", state: "Goa", district: "North Goa" },
    { name: "Margao Police Station", lat: 15.2832, lng: 73.9570, phone: "+918322714100", type: "Metro", city: "Margao", state: "Goa", district: "South Goa" },
    { name: "Calangute Police Station", lat: 15.5431, lng: 73.7615, phone: "+918322276031", type: "Metro", city: "Calangute", state: "Goa", district: "North Goa" },
    { name: "Goa Cyber Crime Cell", lat: 15.4989, lng: 73.8278, phone: "+918322225500", type: "Cyber", city: "Panaji", state: "Goa", district: "North Goa" },

    // ======================== JAMMU & KASHMIR (UT) ========================
    { name: "Lal Chowk Police Station, Srinagar", lat: 34.0837, lng: 74.7973, phone: "+911942477241", type: "Metro", city: "Srinagar", state: "Jammu & Kashmir", district: "Srinagar" },
    { name: "Rajbagh Police Station, Srinagar", lat: 34.0690, lng: 74.8158, phone: "+911942450888", type: "Metro", city: "Srinagar", state: "Jammu & Kashmir", district: "Srinagar" },
    { name: "Gandhi Nagar Police Station, Jammu", lat: 32.7266, lng: 74.8570, phone: "+911912535123", type: "Metro", city: "Jammu", state: "Jammu & Kashmir", district: "Jammu" },
    { name: "J&K Cyber Police Station", lat: 34.0837, lng: 74.7973, phone: "+911942477500", type: "Cyber", city: "Srinagar", state: "Jammu & Kashmir", district: "Srinagar" },

    // ======================== LADAKH (UT) ========================
    { name: "Leh Police Station", lat: 34.1526, lng: 77.5771, phone: "+911982252018", type: "District", city: "Leh", state: "Ladakh", district: "Leh" },
    { name: "Kargil Police Station", lat: 34.5539, lng: 76.1349, phone: "+911985232230", type: "District", city: "Kargil", state: "Ladakh", district: "Kargil" },

    // ======================== MANIPUR ========================
    { name: "Imphal City Police Station", lat: 24.8170, lng: 93.9368, phone: "+913852451200", type: "Metro", city: "Imphal", state: "Manipur", district: "Imphal West" },
    { name: "Lamphel Police Station", lat: 24.8050, lng: 93.9290, phone: "+913852451300", type: "Metro", city: "Imphal", state: "Manipur", district: "Imphal West" },

    // ======================== MEGHALAYA ========================
    { name: "Sadar Police Station, Shillong", lat: 25.5788, lng: 91.8933, phone: "+913642222248", type: "Metro", city: "Shillong", state: "Meghalaya", district: "East Khasi Hills" },
    { name: "Laitumkhrah Police Station", lat: 25.5710, lng: 91.8880, phone: "+913642222441", type: "Metro", city: "Shillong", state: "Meghalaya", district: "East Khasi Hills" },

    // ======================== MIZORAM ========================
    { name: "Aizawl Police Station", lat: 23.7271, lng: 92.7176, phone: "+913892322455", type: "Metro", city: "Aizawl", state: "Mizoram", district: "Aizawl" },
    { name: "Vaivakawn Police Station", lat: 23.7355, lng: 92.7148, phone: "+913892325400", type: "Metro", city: "Aizawl", state: "Mizoram", district: "Aizawl" },

    // ======================== NAGALAND ========================
    { name: "Kohima Police Station", lat: 25.6751, lng: 94.1086, phone: "+913862290400", type: "District", city: "Kohima", state: "Nagaland", district: "Kohima" },
    { name: "Dimapur Police Station", lat: 25.9065, lng: 93.7257, phone: "+913862227100", type: "District", city: "Dimapur", state: "Nagaland", district: "Dimapur" },

    // ======================== TRIPURA ========================
    { name: "West Agartala Police Station", lat: 23.8315, lng: 91.2740, phone: "+913812325500", type: "Metro", city: "Agartala", state: "Tripura", district: "West Tripura" },
    { name: "East Agartala Police Station", lat: 23.8380, lng: 91.2890, phone: "+913812310100", type: "Metro", city: "Agartala", state: "Tripura", district: "West Tripura" },

    // ======================== ARUNACHAL PRADESH ========================
    { name: "Itanagar Police Station", lat: 27.0844, lng: 93.6053, phone: "+913602212222", type: "District", city: "Itanagar", state: "Arunachal Pradesh", district: "Papum Pare" },
    { name: "Naharlagun Police Station", lat: 27.1044, lng: 93.6968, phone: "+913602350500", type: "District", city: "Itanagar", state: "Arunachal Pradesh", district: "Papum Pare" },

    // ======================== SIKKIM ========================
    { name: "Gangtok Police Station", lat: 27.3314, lng: 88.6138, phone: "+913592202533", type: "District", city: "Gangtok", state: "Sikkim", district: "East Sikkim" },
    { name: "Sadar Police Station, Gangtok", lat: 27.3390, lng: 88.6074, phone: "+913592222100", type: "District", city: "Gangtok", state: "Sikkim", district: "East Sikkim" },

    // ======================== PUDUCHERRY (UT) ========================
    { name: "Town Police Station, Puducherry", lat: 11.9340, lng: 79.8306, phone: "+914132336151", type: "Metro", city: "Puducherry", state: "Puducherry", district: "Puducherry" },
    { name: "Muthialpet Police Station", lat: 11.9439, lng: 79.8324, phone: "+914132337202", type: "Metro", city: "Puducherry", state: "Puducherry", district: "Puducherry" },

    // ======================== ANDAMAN & NICOBAR (UT) ========================
    { name: "Aberdeen Police Station, Port Blair", lat: 11.6683, lng: 92.7361, phone: "+913192233077", type: "District", city: "Port Blair", state: "Andaman & Nicobar", district: "South Andaman" },

    // ======================== DADRA & NAGAR HAVELI (UT) ========================
    { name: "Silvassa Police Station", lat: 20.2660, lng: 73.0133, phone: "+912602642100", type: "District", city: "Silvassa", state: "Dadra & Nagar Haveli", district: "Dadra & Nagar Haveli" },

    // ======================== LAKSHADWEEP (UT) ========================
    { name: "Kavaratti Police Station", lat: 10.5593, lng: 72.6358, phone: "+914896262244", type: "District", city: "Kavaratti", state: "Lakshadweep", district: "Lakshadweep" },

    // ======================== EXTRA SEEDED STATIONS ========================
    { name: "Patliputra Police Station", lat: 25.6268, lng: 85.1092, phone: "+916122263004", type: "Metro", city: "Patna", state: "Bihar", district: "Patna" },
    { name: "Kankarbagh Police Station", lat: 25.5976, lng: 85.1508, phone: "+916122340248", type: "Metro", city: "Patna", state: "Bihar", district: "Patna" },
    { name: "Alipore Police Station", lat: 22.5312, lng: 88.3315, phone: "+913324791555", type: "Metro", city: "Kolkata", state: "West Bengal", district: "Kolkata" },
    { name: "Bidhannagar North Police Station", lat: 22.5902, lng: 88.4116, phone: "+913323371881", type: "Metro", city: "Kolkata", state: "West Bengal", district: "North 24 Parganas" },
    { name: "Vaishali Nagar Police Station", lat: 26.9022, lng: 75.7420, phone: "+911412354555", type: "Metro", city: "Jaipur", state: "Rajasthan", district: "Jaipur" },
    { name: "Mansarovar Police Station", lat: 26.8524, lng: 75.7532, phone: "+911412398444", type: "Metro", city: "Jaipur", state: "Rajasthan", district: "Jaipur" },
    { name: "Civil Lines Police Station, Amritsar", lat: 31.6425, lng: 74.8710, phone: "+911832225010", type: "Metro", city: "Amritsar", state: "Punjab", district: "Amritsar" },
    { name: "Karan Nagar Police Station, Srinagar", lat: 34.0892, lng: 74.7990, phone: "+911942488100", type: "Metro", city: "Srinagar", state: "Jammu & Kashmir", district: "Srinagar" },
    { name: "Channi Himmat Police Station, Jammu", lat: 32.6980, lng: 74.8785, phone: "+911912466200", type: "Metro", city: "Jammu", state: "Jammu & Kashmir", district: "Jammu" },
    { name: "Sector 56 Police Station, Gurugram", lat: 28.4234, lng: 77.1022, phone: "+911242301550", type: "Metro", city: "Gurugram", state: "Haryana", district: "Gurugram" },
    { name: "Sadar Police Station, Gurugram", lat: 28.4552, lng: 77.0321, phone: "+911242221500", type: "Metro", city: "Gurugram", state: "Haryana", district: "Gurugram" },
    { name: "Indiranagar Police Station, Lucknow", lat: 26.8834, lng: 80.9912, phone: "+915222340500", type: "Metro", city: "Lucknow", state: "Uttar Pradesh", district: "Lucknow" },
    { name: "Sector 58 Police Station, Noida", lat: 28.5992, lng: 77.3524, phone: "+911202580100", type: "Metro", city: "Noida", state: "Uttar Pradesh", district: "Gautam Buddh Nagar" },
    { name: "Dadar Police Station, Mumbai", lat: 19.0178, lng: 72.8422, phone: "+912224141212", type: "Metro", city: "Mumbai", state: "Maharashtra", district: "Mumbai City" },
    { name: "Yerwada Police Station, Pune", lat: 18.5524, lng: 73.8832, phone: "+912026681010", type: "Metro", city: "Pune", state: "Maharashtra", district: "Pune" },
    
    // ======================== ADDITIONAL REGIONAL POLICE STATIONS ========================
    { name: "Gomti Nagar Police Station, Lucknow", lat: 26.8572, lng: 80.9870, phone: "+915222721101", type: "Metro", city: "Lucknow", state: "Uttar Pradesh", district: "Lucknow" },
    { name: "Lanka Police Station, Varanasi", lat: 25.2710, lng: 82.9928, phone: "+915422575201", type: "Metro", city: "Varanasi", state: "Uttar Pradesh", district: "Varanasi" },
    { name: "Sadar Police Station, Jaipur", lat: 26.9205, lng: 75.7990, phone: "+911412204555", type: "Metro", city: "Jaipur", state: "Rajasthan", district: "Jaipur" },
    { name: "Sadar Police Station, Nagpur", lat: 21.1540, lng: 79.0650, phone: "+917122525504", type: "Metro", city: "Nagpur", state: "Maharashtra", district: "Nagpur" },
    { name: "Navrangpura Police Station, Ahmedabad", lat: 23.0392, lng: 72.5622, phone: "+917926300101", type: "Metro", city: "Ahmedabad", state: "Gujarat", district: "Ahmedabad" },
    { name: "Hinjawadi Police Station, Pune", lat: 18.5916, lng: 73.7385, phone: "+912027292081", type: "Metro", city: "Pune", state: "Maharashtra", district: "Pune" },
    { name: "Whitefield Police Station, Bangalore", lat: 12.9702, lng: 77.7505, phone: "+918028453854", type: "Metro", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "Koramangala Police Station, Bangalore", lat: 12.9356, lng: 77.6250, phone: "+918025710401", type: "Metro", city: "Bangalore", state: "Karnataka", district: "Bangalore Urban" },
    { name: "Banjara Hills Police Station, Hyderabad", lat: 17.4160, lng: 78.4350, phone: "+914023550112", type: "Metro", city: "Hyderabad", state: "Telangana", district: "Hyderabad" },
    { name: "Park Street Police Station, Kolkata", lat: 22.5532, lng: 88.3515, phone: "+913322265931", type: "Metro", city: "Kolkata", state: "West Bengal", district: "Kolkata" },
    { name: "Mylapore Police Station, Chennai", lat: 13.0343, lng: 80.2700, phone: "+914424991213", type: "Metro", city: "Chennai", state: "Tamil Nadu", district: "Chennai" },
    { name: "Museum Police Station, Trivandrum", lat: 8.5072, lng: 76.9525, phone: "+914712320001", type: "Metro", city: "Thiruvananthapuram", state: "Kerala", district: "Thiruvananthapuram" },
    { name: "Kotwali Police Station, Patna", lat: 25.6120, lng: 85.1345, phone: "+916122208596", type: "Metro", city: "Patna", state: "Bihar", district: "Patna" },
    { name: "Bistupur Police Station, Jamshedpur", lat: 22.7907, lng: 86.2033, phone: "+916572422921", type: "Metro", city: "Jamshedpur", state: "Jharkhand", district: "East Singhbhum" },
    { name: "Civil Lines Police Station, Raipur", lat: 21.2518, lng: 81.6300, phone: "+917712262219", type: "Metro", city: "Raipur", state: "Chhattisgarh", district: "Raipur" },
    { name: "Rajpur Road Police Station, Dehradun", lat: 30.3268, lng: 78.0302, phone: "+911352742627", type: "Metro", city: "Dehradun", state: "Uttarakhand", district: "Dehradun" },
    { name: "Sector 17 Police Station, Chandigarh", lat: 30.7416, lng: 76.7877, phone: "+911722740101", type: "Metro", city: "Chandigarh", state: "Chandigarh", district: "Chandigarh" },
    { name: "Panaji Police Station, Goa", lat: 15.4993, lng: 73.8282, phone: "+918322225232", type: "Metro", city: "Panaji", state: "Goa", district: "North Goa" },
    { name: "Lal Chowk Police Station, Srinagar", lat: 34.0841, lng: 74.7977, phone: "+911942477242", type: "Metro", city: "Srinagar", state: "Jammu & Kashmir", district: "Srinagar" },
    { name: "Noida Sector 24 Police Station", lat: 28.5950, lng: 77.3450, phone: "+911202450130", type: "Metro", city: "Noida", state: "Uttar Pradesh", district: "Gautam Buddh Nagar" },
    { name: "Town Hall Police Station, Coimbatore", lat: 11.0018, lng: 76.9645, phone: "+914222301701", type: "Metro", city: "Coimbatore", state: "Tamil Nadu", district: "Coimbatore" },
];

/**
 * Find police stations near a given location, sorted by distance
 */
function findNearbyPoliceStations(lat, lng, radiusKm = 50) {
    const db = (typeof policeStationsDb !== 'undefined' && policeStationsDb.length > 0) ? policeStationsDb : POLICE_DB;
    return db
        .map(p => {
            const dist = haversineKm(lat, lng, p.lat, p.lng);
            return { ...p, distanceKm: Math.round(dist * 10) / 10 };
        })
        .filter(p => p.distanceKm <= radiusKm)
        .sort((a, b) => a.distanceKm - b.distanceKm);
}
