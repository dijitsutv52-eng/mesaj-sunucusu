const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs'); // Dosya okuma/yazma kütüphanesi (Node.js içinde hazırdır)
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

// Sunucu açıldığında eski mesajları dosyadan okuyan yardımcı fonksiyon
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

// Yeni mesaj geldiğinde dosyaya kaydeden yardımcı fonksiyon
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

    // 🚀 ÖNEMLİ: Yeni bağlanan kullanıcıya eski mesaj geçmişini anında gönderir
    const gecmisMesajlar = mesajlariYukle();
    gecmisMesajlar.forEach((mesaj) => {
        socket.emit('mesaj_al', mesaj);
    });

    socket.on('mesaj_gonder', (veri) => {
        // Gelen mesajı önce dosyaya kaydet
        mesajiKaydet(veri);
        // Sonra herkese anlık olarak dağıt
        io.emit('mesaj_al', veri);
    });

    socket.on('disconnect', () => {
        console.log('Kullanıcı ayrıldı: ' + socket.id);
    });
});

server.listen(3000, () => {
    console.log('Profesyonel ve kalıcı sunucu 3000 portunda çalışıyor...');
});
