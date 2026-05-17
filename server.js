const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs'); 
const path = require('path');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const DOSYA_YOLU = path.join(__dirname, 'mesajlar.json');

// 🚀 YENİ: Tarayıcıdan girildiğinde index.html sayfasını göster
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

function mesajlariYukle() {
    try {
        if (fs.existsSync(DOSYA_YOLU)) {
            const dosyaIcerigi = fs.readFileSync(DOSYA_YOLU, 'utf8');
            return JSON.parse(dosyaIcerigi);
        }
    } catch (hata) {
        console.log("Mesajlar yüklenirken hata oluştu:", hata);
    }
    return [];
}

function mesajiKaydet(yeniMesaj) {
    try {
        const mevcutMesajlar = mesajlariYukle();
        mevcutMesajlar.push(yeniMesaj);
        fs.writeFileSync(DOSYA_YOLU, JSON.stringify(mevcutMesajlar, null, 2), 'utf8');
    } catch (hata) {
        console.log("Mesaj kaydedilirken hata oluştu:", hata);
    }
}

io.on('connection', (socket) => {
    console.log('Bir kullanıcı bağlandı: ' + socket.id);

    const gecmisMesajlar = mesajlariYukle();
    gecmisMesajlar.forEach((mesaj) => {
        socket.emit('mesaj_al', mesaj);
    });

    socket.on('mesaj_gonder', (veri) => {
        const simdi = new Date();
        const saatBilgisi = simdi.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

        const zenginlestirilmisMesaj = {
            kullanici: veri.kullanici || "Anonim",
            metin: veri.metin,
            saat: saatBilgisi
        };

        mesajiKaydet(zenginlestirilmisMesaj);
        io.emit('mesaj_al', zenginlestirilmisMesaj);
    });

    socket.on('disconnect', () => {
        console.log('Kullanıcı ayrıldı: ' + socket.id);
    });
});

server.listen(3000, () => {
    console.log('Sunucu 3000 portunda çalışıyor...');
});
