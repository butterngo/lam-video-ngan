// Built-in gazetteer for globe-pins: ~300 places (lat, lon rounded to 0.01). Name~alias|country|lat|lon. Public geographic facts.
// Lookup: LvnGaz.find("Hà Nội" | "ha noi" | "Hanoi") -> {name, country, lat, lon} or null (diacritics, case and "đ" ignored).
(function () {
  const RAW = `
Hà Nội~Hanoi|Việt Nam|21.03|105.85
TP. Hồ Chí Minh~TP.HCM~TPHCM~HCM~Sài Gòn~Ho Chi Minh City~Saigon|Việt Nam|10.78|106.70
Đà Nẵng~Da Nang|Việt Nam|16.05|108.21
Hải Phòng~Hai Phong|Việt Nam|20.84|106.69
Cần Thơ~Can Tho|Việt Nam|10.04|105.79
Huế~Hue|Việt Nam|16.46|107.59
Nha Trang|Việt Nam|12.24|109.19
Đà Lạt~Da Lat|Việt Nam|11.94|108.44
Vinh|Việt Nam|18.68|105.68
Quy Nhơn~Quy Nhon|Việt Nam|13.78|109.22
Phú Quốc~Phu Quoc|Việt Nam|10.29|103.98
Hạ Long~Ha Long|Việt Nam|20.95|107.08
Buôn Ma Thuột~Buon Ma Thuot|Việt Nam|12.67|108.04
Vũng Tàu~Vung Tau|Việt Nam|10.35|107.08
Hoàng Sa~Paracel Islands|Việt Nam|16.50|112.00
Trường Sa~Spratly Islands|Việt Nam|10.00|114.00
Côn Đảo~Con Dao|Việt Nam|8.69|106.61
Đồng Hới~Dong Hoi|Việt Nam|17.47|106.62
Cam Ranh|Việt Nam|11.92|109.15
Điện Biên Phủ~Dien Bien Phu|Việt Nam|21.39|103.02
Phan Thiết~Phan Thiet|Việt Nam|10.93|108.10
Hà Tiên~Ha Tien|Việt Nam|10.38|104.49
Bangkok|Thái Lan|13.76|100.50
Chiang Mai|Thái Lan|18.79|98.98
Phuket|Thái Lan|7.88|98.39
Phnom Penh|Campuchia|11.56|104.93
Siem Reap|Campuchia|13.36|103.86
Viêng Chăn~Vientiane|Lào|17.97|102.60
Luang Prabang|Lào|19.89|102.13
Yangon~Rangoon|Myanmar|16.84|96.17
Naypyidaw|Myanmar|19.76|96.08
Kuala Lumpur|Malaysia|3.14|101.69
Penang~George Town|Malaysia|5.41|100.33
Singapore|Singapore|1.35|103.82
Jakarta|Indonesia|-6.21|106.85
Bali~Denpasar|Indonesia|-8.65|115.22
Surabaya|Indonesia|-7.25|112.75
Manila|Philippines|14.60|120.98
Cebu|Philippines|10.32|123.89
Bandar Seri Begawan|Brunei|4.94|114.95
Dili|Đông Timor|-8.56|125.57
Bắc Kinh~Beijing|Trung Quốc|39.90|116.41
Thượng Hải~Shanghai|Trung Quốc|31.23|121.47
Thâm Quyến~Shenzhen|Trung Quốc|22.54|114.06
Quảng Châu~Guangzhou|Trung Quốc|23.13|113.26
Hàng Châu~Hangzhou|Trung Quốc|30.27|120.15
Thành Đô~Chengdu|Trung Quốc|30.57|104.07
Vũ Hán~Wuhan|Trung Quốc|30.59|114.31
Tây An~Xi'an|Trung Quốc|34.34|108.94
Trùng Khánh~Chongqing|Trung Quốc|29.56|106.55
Nam Kinh~Nanjing|Trung Quốc|32.06|118.80
Hồng Kông~Hong Kong|Trung Quốc|22.32|114.17
Ma Cao~Macau|Trung Quốc|22.20|113.55
Đài Bắc~Taipei|Đài Loan|25.03|121.57
Cao Hùng~Kaohsiung|Đài Loan|22.63|120.30
Tokyo~Tokyo|Nhật Bản|35.68|139.69
Osaka|Nhật Bản|34.69|135.50
Kyoto|Nhật Bản|35.01|135.77
Nagoya|Nhật Bản|35.18|136.91
Fukuoka|Nhật Bản|33.59|130.40
Sapporo|Nhật Bản|43.06|141.35
Seoul|Hàn Quốc|37.57|126.98
Busan|Hàn Quốc|35.18|129.08
Bình Nhưỡng~Pyongyang|Triều Tiên|39.04|125.76
Ulaanbaatar|Mông Cổ|47.89|106.91
New Delhi~Delhi|Ấn Độ|28.61|77.21
Mumbai|Ấn Độ|19.08|72.88
Bengaluru~Bangalore|Ấn Độ|12.97|77.59
Chennai|Ấn Độ|13.08|80.27
Hyderabad|Ấn Độ|17.39|78.49
Kolkata|Ấn Độ|22.57|88.36
Pune|Ấn Độ|18.52|73.86
Ahmedabad|Ấn Độ|23.02|72.57
Dhaka|Bangladesh|23.81|90.41
Karachi|Pakistan|24.86|67.01
Lahore|Pakistan|31.55|74.34
Islamabad|Pakistan|33.68|73.05
Kathmandu|Nepal|27.72|85.32
Colombo|Sri Lanka|6.93|79.86
Kabul|Afghanistan|34.53|69.17
Tashkent|Uzbekistan|41.30|69.24
Almaty|Kazakhstan|43.24|76.89
Astana|Kazakhstan|51.17|71.43
Dubai|UAE|25.20|55.27
Abu Dhabi|UAE|24.45|54.38
Doha|Qatar|25.29|51.53
Riyadh|Ả Rập Xê Út|24.71|46.68
Jeddah|Ả Rập Xê Út|21.54|39.17
Kuwait City|Kuwait|29.38|47.99
Muscat|Oman|23.59|58.41
Tehran|Iran|35.69|51.39
Baghdad|Iraq|33.31|44.37
Istanbul|Thổ Nhĩ Kỳ|41.01|28.98
Ankara|Thổ Nhĩ Kỳ|39.93|32.86
Tel Aviv|Israel|32.09|34.78
Jerusalem|Israel|31.77|35.21
Amman|Jordan|31.95|35.93
Beirut|Liban|33.89|35.50
Baku|Azerbaijan|40.41|49.87
Tbilisi|Gruzia|41.72|44.79
Yerevan|Armenia|40.18|44.51
London|Anh|51.51|-0.13
Manchester|Anh|53.48|-2.24
Edinburgh|Scotland|55.95|-3.19
Dublin|Ireland|53.35|-6.26
Paris|Pháp|48.86|2.35
Marseille|Pháp|43.30|5.37
Lyon|Pháp|45.76|4.84
Berlin|Đức|52.52|13.40
Munich~München|Đức|48.14|11.58
Frankfurt|Đức|50.11|8.68
Hamburg|Đức|53.55|9.99
Madrid|Tây Ban Nha|40.42|-3.70
Barcelona|Tây Ban Nha|41.39|2.17
Lisbon|Bồ Đào Nha|38.72|-9.14
Rome|Ý|41.90|12.50
Milan|Ý|45.46|9.19
Amsterdam|Hà Lan|52.37|4.90
Rotterdam|Hà Lan|51.92|4.48
Brussels|Bỉ|50.85|4.35
Luxembourg|Luxembourg|49.61|6.13
Zurich|Thụy Sĩ|47.38|8.54
Geneva|Thụy Sĩ|46.20|6.14
Vienna|Áo|48.21|16.37
Prague|Séc|50.08|14.44
Warsaw|Ba Lan|52.23|21.01
Krakow|Ba Lan|50.06|19.94
Budapest|Hungary|47.50|19.04
Bucharest|Romania|44.43|26.10
Sofia|Bulgaria|42.70|23.32
Athens|Hy Lạp|37.98|23.73
Belgrade|Serbia|44.79|20.45
Zagreb|Croatia|45.81|15.98
Copenhagen|Đan Mạch|55.68|12.57
Stockholm|Thụy Điển|59.33|18.07
Oslo|Na Uy|59.91|10.75
Helsinki|Phần Lan|60.17|24.94
Reykjavik|Iceland|64.15|-21.94
Tallinn|Estonia|59.44|24.75
Riga|Latvia|56.95|24.11
Vilnius|Litva|54.69|25.28
Kyiv~Kiev|Ukraine|50.45|30.52
Minsk|Belarus|53.90|27.57
Moscow~Mát-xcơ-va~Moskva|Nga|55.76|37.62
Saint Petersburg|Nga|59.93|30.34
Novosibirsk|Nga|55.03|82.92
Vladivostok|Nga|43.12|131.89
New York|Mỹ|40.71|-74.01
Washington|Mỹ|38.91|-77.04
Boston|Mỹ|42.36|-71.06
Philadelphia|Mỹ|39.95|-75.17
Atlanta|Mỹ|33.75|-84.39
Miami|Mỹ|25.76|-80.19
Chicago|Mỹ|41.88|-87.63
Detroit|Mỹ|42.33|-83.05
Houston|Mỹ|29.76|-95.37
Dallas|Mỹ|32.78|-96.80
Austin|Mỹ|30.27|-97.74
Denver|Mỹ|39.74|-104.99
Phoenix|Mỹ|33.45|-112.07
Las Vegas|Mỹ|36.17|-115.14
Los Angeles|Mỹ|34.05|-118.24
San Diego|Mỹ|32.72|-117.16
San Francisco|Mỹ|37.77|-122.42
San Jose~Silicon Valley|Mỹ|37.34|-121.89
Palo Alto|Mỹ|37.44|-122.14
Seattle|Mỹ|47.61|-122.33
Portland|Mỹ|45.52|-122.68
Salt Lake City|Mỹ|40.76|-111.89
Minneapolis|Mỹ|44.98|-93.27
Pittsburgh|Mỹ|40.44|-79.99
Honolulu|Mỹ|21.31|-157.86
Anchorage|Mỹ|61.22|-149.90
Toronto|Canada|43.65|-79.38
Montreal|Canada|45.50|-73.57
Ottawa|Canada|45.42|-75.70
Vancouver|Canada|49.28|-123.12
Calgary|Canada|51.05|-114.07
Mexico City|Mexico|19.43|-99.13
Guadalajara|Mexico|20.66|-103.35
Monterrey|Mexico|25.69|-100.32
Havana|Cuba|23.11|-82.37
Panama City|Panama|8.98|-79.52
San José Costa Rica~San Jose Costa Rica|Costa Rica|9.93|-84.08
Bogotá~Bogota|Colombia|4.71|-74.07
Medellín~Medellin|Colombia|6.24|-75.58
Caracas|Venezuela|10.48|-66.90
Quito|Ecuador|-0.18|-78.47
Lima|Peru|-12.05|-77.04
La Paz|Bolivia|-16.50|-68.15
Santiago|Chile|-33.45|-70.67
Buenos Aires|Argentina|-34.60|-58.38
Montevideo|Uruguay|-34.90|-56.16
Asunción~Asuncion|Paraguay|-25.26|-57.58
São Paulo~Sao Paulo|Brazil|-23.55|-46.63
Rio de Janeiro|Brazil|-22.91|-43.17
Brasília~Brasilia|Brazil|-15.79|-47.88
Cairo|Ai Cập|30.04|31.24
Alexandria|Ai Cập|31.20|29.92
Tripoli|Libya|32.89|13.19
Tunis|Tunisia|36.81|10.18
Algiers|Algeria|36.75|3.06
Casablanca|Maroc|33.57|-7.59
Rabat|Maroc|34.02|-6.84
Dakar|Senegal|14.72|-17.47
Accra|Ghana|5.60|-0.19
Lagos|Nigeria|6.52|3.38
Abuja|Nigeria|9.08|7.40
Abidjan|Bờ Biển Ngà|5.36|-4.01
Addis Ababa|Ethiopia|9.03|38.74
Nairobi|Kenya|-1.29|36.82
Kampala|Uganda|0.35|32.58
Dar es Salaam|Tanzania|-6.79|39.21
Kigali|Rwanda|-1.95|30.06
Kinshasa|CHDC Congo|-4.44|15.27
Luanda|Angola|-8.84|13.23
Lusaka|Zambia|-15.39|28.32
Harare|Zimbabwe|-17.83|31.05
Maputo|Mozambique|-25.97|32.57
Johannesburg|Nam Phi|-26.20|28.05
Cape Town|Nam Phi|-33.92|18.42
Antananarivo|Madagascar|-18.88|47.51
Khartoum|Sudan|15.50|32.56
Sydney|Úc|-33.87|151.21
Melbourne|Úc|-37.81|144.96
Brisbane|Úc|-27.47|153.03
Perth|Úc|-31.95|115.86
Adelaide|Úc|-34.93|138.60
Canberra|Úc|-35.28|149.13
Auckland|New Zealand|-36.85|174.76
Wellington|New Zealand|-41.29|174.78
Port Moresby|Papua New Guinea|-9.44|147.18
Suva|Fiji|-18.14|178.44
Noumea~Nouméa|New Caledonia|-22.26|166.45
Papeete|Polynésie thuộc Pháp|-17.54|-149.57
Nuuk|Greenland|64.18|-51.72
Ulan Ude|Nga|51.83|107.60
Yakutsk|Nga|62.03|129.73
Urumqi|Trung Quốc|43.83|87.62
Lhasa|Trung Quốc|29.65|91.12
Kunming|Trung Quốc|25.04|102.71
Qingdao|Trung Quốc|36.07|120.38
Tianjin|Trung Quốc|39.34|117.36
Bellevue|Mỹ|47.61|-122.20
Cyberjaya|Malaysia|2.92|101.65
Hsinchu|Đài Loan|24.80|120.97
Taichung|Đài Loan|24.15|120.67
Shenyang|Trung Quốc|41.80|123.43
Harbin|Trung Quốc|45.80|126.53
Chittagong|Bangladesh|22.36|91.78
Hà Giang|Việt Nam|22.82|104.98
Lào Cai~Sa Pa|Việt Nam|22.34|103.84
Điện Biên Phủ|Việt Nam|21.39|103.02
Thanh Hóa~Thanh Hoa|Việt Nam|19.81|105.78
Đồng Hới~Dong Hoi|Việt Nam|17.47|106.62
Pleiku|Việt Nam|13.98|108.00
Cà Mau~Ca Mau|Việt Nam|9.18|105.15
Hội An~Hoi An|Việt Nam|15.88|108.34
Mũi Né~Mui Ne|Việt Nam|10.93|108.28
Biên Hòa~Bien Hoa|Việt Nam|10.95|106.82
Thủ Dầu Một~Thu Dau Mot|Việt Nam|10.99|106.65
Nam Định~Nam Dinh|Việt Nam|20.42|106.17
Thái Nguyên~Thai Nguyen|Việt Nam|21.59|105.84
Bắc Ninh~Bac Ninh|Việt Nam|21.19|106.08
Quảng Ninh~Cam Pha|Việt Nam|21.01|107.31
Long Xuyên~Long Xuyen|Việt Nam|10.37|105.43
Rạch Giá~Rach Gia|Việt Nam|10.02|105.08
Mỹ Tho~My Tho|Việt Nam|10.36|106.36
Phan Thiết~Phan Thiet|Việt Nam|10.93|108.10
Tuy Hòa~Tuy Hoa|Việt Nam|13.08|109.31
Tam Kỳ~Tam Ky|Việt Nam|15.57|108.47
Quảng Ngãi~Quang Ngai|Việt Nam|15.12|108.80
`;
  const strip = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const idx = new Map(), list = [];
  for (const line of RAW.split("\n")) {
    const p = line.trim().split("|"); if (p.length < 4) continue;
    const names = p[0].split("~"), rec = { name: names[0], country: p[1], lat: +p[2], lon: +p[3] };
    list.push(rec);
    for (const n of names) if (!idx.has(strip(n))) idx.set(strip(n), rec);
  }
  window.LvnGaz = { find: (place) => idx.get(strip(place)) || null, list, strip };
})();
