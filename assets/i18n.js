/* Trois langues (FR, EN, AR) + aide. tr('texte français', {params}) renvoie la traduction ; sans traduction, le français. */
(function(){
const D={
"Connecte-toi pour jouer avec tes amis ou contre les bots.":["Sign in to play with friends or against bots.","سجّل الدخول لتلعب مع أصدقائك أو ضد الروبوتات."],
"Facebook (bientôt)":["Facebook (coming soon)","فيسبوك (قريبًا)"],
"Salut":["Hi","مرحبًا"],"Groupes et championnats":["Groups and championships","المجموعات والبطولات"],
"Se déconnecter":["Sign out","تسجيل الخروج"],"Bois sculpté":["Carved wood","خشب منحوت"],"Ivoire classique":["Classic ivory","عاج كلاسيكي"],
"Jouer contre des bots":["Play against bots","العب ضد الروبوتات"],
"Une partie tout de suite, sans attendre personne.":["A game right now, no waiting.","لعبة فورية دون انتظار أحد."],
"Format":["Format","النمط"],"Toi contre 1 bot":["You vs 1 bot","أنت ضد روبوت واحد"],"Toi + 2 bots":["You + 2 bots","أنت + روبوتان"],
"Toi + 3 bots":["You + 3 bots","أنت + 3 روبوتات"],"Équipes : toi + 1 bot contre 2 bots":["Teams: you + 1 bot vs 2 bots","فرق: أنت + روبوت ضد روبوتين"],
"Règle":["Rule","القاعدة"],"Bloqué":["Blocked","مغلق"],"Avec pioche":["With drawing","مع السحب"],
"Objectif (points)":["Target (points)","الهدف (نقاط)"],"Jouer maintenant":["Play now","العب الآن"],
"Créer une partie en ligne":["Create an online game","إنشاء لعبة عبر الإنترنت"],
"Invite tes amis avec un code.":["Invite your friends with a code.","ادعُ أصدقاءك بواسطة رمز."],
"Mode":["Mode","الطور"],"Individuel":["Individual","فردي"],"Par équipes 2 contre 2":["Teams, 2 vs 2","فرق، اثنان ضد اثنين"],
"Nombre de joueurs":["Number of players","عدد اللاعبين"],"Avec pioche (2-3 joueurs)":["With drawing (2-3 players)","مع السحب (2-3 لاعبين)"],
"Championnat":["Championship","البطولة"],"Aucun (partie libre)":["None (free game)","بدون (لعبة حرة)"],
"Créer la salle":["Create room","إنشاء الغرفة"],"Rejoindre une partie":["Join a game","الانضمام إلى لعبة"],
"Entre le code donné par ton ami.":["Enter the code your friend gave you.","أدخل الرمز الذي أعطاك إياه صديقك."],
"Rejoindre":["Join","انضم"],"CODE":["CODE","الرمز"],"Mes parties":["My games","ألعابي"],
"Reprends une partie en cours.":["Resume a game in progress.","تابع لعبة جارية."],
"salon":["lobby","قاعة الانتظار"],"en cours":["in progress","جارية"],"manche finie":["round over","انتهت الجولة"],"terminée":["finished","منتهية"],
"Aucune partie pour le moment.":["No games yet.","لا توجد ألعاب بعد."],
"Salle":["Room","غرفة"],"réseau bloqué":["network blocked", "الشبكة تحجب الاتصال"],"Le réseau bloque la connexion directe : un serveur relais (TURN) est nécessaire.":["The network blocks the direct connection: a relay server (TURN) is required.", "الشبكة تحجب الاتصال المباشر: يلزم خادم وسيط (TURN)."],"Invite un ami :":["Invite a friend:", "ادعُ صديقاً:"],"E-mail":["Email", "البريد الإلكتروني"],"Rejoins ma partie de Domino : {l} (code {c})":["Join my Domino game: {l} (code {c})", "انضم إلى مباراتي في دومينو: {l} (الرمز {c})"],"Tu es invité à rejoindre la salle {c} : connecte-toi avec Google pour entrer.":["You are invited to join room {c}: sign in with Google to enter.", "أنت مدعو للانضمام إلى الغرفة {c}: سجّل الدخول عبر Google للدخول."],"Jouer sans compte":["Play without an account", "العب دون حساب"],"— ou —":["— or —", "— أو —"],"Démo gratuite : parties contre des bots, sans connexion Google.":["Free demo: games against bots, no Google sign-in.", "تجربة مجانية: مباريات ضد الروبوتات دون تسجيل الدخول عبر Google."],"Mode démo":["Demo mode", "وضع التجربة"],"Tu joues sans compte : parties contre des bots uniquement, aucune donnée enregistrée durablement. Connecte-toi avec Google pour jouer avec tes amis, créer des groupes et des championnats.":["You are playing without an account: games against bots only, nothing is stored long-term. Sign in with Google to play with friends and create groups and championships.", "أنت تلعب دون حساب: مباريات ضد الروبوتات فقط ولا تُحفظ أي بيانات بشكل دائم. سجّل الدخول عبر Google للعب مع أصدقائك وإنشاء المجموعات والبطولات."],"Se connecter avec Google":["Sign in with Google", "تسجيل الدخول عبر Google"],"Réservé aux comptes Google : connecte-toi pour utiliser cette fonction":["Reserved for Google accounts: sign in to use this feature", "مخصص لحسابات Google: سجّل الدخول لاستخدام هذه الميزة"],"Trop de démos en ce moment, réessaie dans un instant":["Too many demos right now, try again in a moment", "عدد التجارب كبير حالياً، حاول بعد قليل"],"version":["version", "الإصدار"],"nouveautés":["what's new", "المستجدات"],"Actualiser":["Refresh", "تحديث"],"Confidentialité":["Privacy", "الخصوصية"],"Conditions":["Terms", "الشروط"],"✓ Tout est à jour":["✓ Everything is up to date", "✓ كل شيء محدّث"],"⚠ Le serveur est en retard : à déployer":["⚠ The server is behind: to be deployed", "⚠ الخادم متأخر: يجب نشر التحديث"],"⚠ Le site est en retard : à publier (patienter 1 à 2 minutes)":["⚠ The site is behind: to be published (wait 1 to 2 minutes)", "⚠ الموقع متأخر: في انتظار النشر (انتظر دقيقة أو دقيقتين)"],"? Version du site illisible (fichier version.json absent ou hors ligne)":["? Site version unreadable (version.json missing or offline)", "؟ تعذّر قراءة إصدار الموقع (الملف غير موجود أو لا اتصال)"],"Relire les données depuis le serveur":["Reload data from the server", "إعادة قراءة البيانات من الخادم"],"Langue":["Language", "اللغة"],"Mode clair / sombre":["Light / dark mode", "الوضع الفاتح / الداكن"],"Mode sombre":["Dark mode", "الوضع الداكن"],"Tu es invité à rejoindre un groupe":["You’re invited to join a group", "أنت مدعو للانضمام إلى مجموعة"],"Connecte-toi : tu entreras directement dans le groupe.":["Sign in: you’ll join the group right away.", "سجّل الدخول: ستنضم إلى المجموعة مباشرة."],"Se connecter":["Sign in", "تسجيل الدخول"],"Rejoins « {n} » sur Domino :":["Join “{n}” on Domino:", "انضم إلى «{n}» على دومينو:"],"Inviter des joueurs":["Invite players", "دعوة لاعبين"],"Ceux qui ouvrent le lien et se connectent rejoignent directement le groupe.":["Anyone who opens the link and signs in joins the group directly.", "كل من يفتح الرابط ويسجّل الدخول ينضم إلى المجموعة مباشرة."],"Copier le lien":["Copy link", "نسخ الرابط"],"Partager":["Share", "مشاركة"],"Mon application e-mail":["My email app", "تطبيق البريد"],"Invitation sur Domino":["Invitation to Domino", "دعوة إلى دومينو"],"Invitation par e-mail":["Invite by email", "دعوة بالبريد الإلكتروني"],"Envoyer":["Send", "إرسال"],"Nouveau lien (désactive l’ancien)":["New link (disables the old one)", "رابط جديد (يلغي القديم)"],"Lien copié.":["Link copied.", "تم نسخ الرابط."],"{n} invitation(s) envoyée(s).":["{n} invitation(s) sent.", "تم إرسال {n} دعوة."],"Envoi impossible pour : {l}. Partage plutôt le lien.":["Could not send to: {l}. Share the link instead.", "تعذّر الإرسال إلى: {l}. شارك الرابط بدلاً من ذلك."],"Générer un nouveau lien ? L’ancien lien ne fonctionnera plus.":["Generate a new link? The old link will stop working.", "إنشاء رابط جديد؟ سيتوقف الرابط القديم."],"Inviter":["Invite", "دعوة"],"Adresse e-mail invalide":["Invalid email address", "عنوان بريد إلكتروني غير صالح"],"10 adresses maximum par envoi":["10 addresses maximum per send", "10 عناوين كحد أقصى لكل إرسال"],"Limite d'invitations atteinte pour aujourd'hui":["Invitation limit reached for today", "تم بلوغ حد الدعوات لهذا اليوم"],"Groupe introuvable":["Group not found", "المجموعة غير موجودة"],"Supprimer ce journal":["Delete this journal","حذف هذا السجل"],"Supprimer le journal « {n} », ses saisons, ses parties et ses membres ? Cette action est définitive.":["Delete the journal “{n}”, its seasons, games and members? This cannot be undone.","حذف السجل «{n}» ومواسمه ومبارياته وأعضائه؟ لا يمكن التراجع."],"Seul le créateur du journal peut le supprimer":["Only the journal’s creator can delete it","منشئ السجل وحده يمكنه حذفه"],"Saisons":["Seasons","المواسم"],"Rendre admin":["Make admin","جعله مشرفاً"],"Retirer admin":["Remove admin","إزالة الإشراف"],"Il faut au moins un admin":["There must be at least one admin","يجب أن يبقى مشرف واحد على الأقل"],"Un invité sans compte ne peut pas être admin":["A guest without an account can’t be admin","لا يمكن لضيف بلا حساب أن يكون مشرفاً"],"Membre introuvable":["Member not found","العضو غير موجود"],"Nouveau journal":["New journal","سجل جديد"],"Nom du journal":["Journal name","اسم السجل"],"Saison 1":["Season 1","الموسم 1"],"Trier":["Sort","ترتيب"],"Supprimer le championnat « {n} » et toutes ses parties ?":["Delete the championship “{n}” and all its games?","حذف البطولة «{n}» وكل مبارياتها؟"],"Championnats et groupes":["Championships and groups", "البطولات والمجموعات"],"Classements, duos, saisons : suis tes statistiques avec tes amis, même sans jouer ici.":["Rankings, pairs, seasons: follow your stats with friends, even without playing here.", "الترتيب والثنائيات والمواسم: تابع إحصائياتك مع أصدقائك حتى دون اللعب هنا."],"Ouvrir mes groupes":["Open my groups", "فتح مجموعاتي"],"Journal des scores":["Score journal", "سجل النتائج"],"Tu joues ailleurs ? Note le score d’une partie : le classement et les statistiques se mettent à jour tout seuls.":["Playing elsewhere? Log a game's score: rankings and stats update by themselves.", "تلعب في مكان آخر؟ سجّل نتيجة المباراة: يتحدّث الترتيب والإحصائيات تلقائياً."],"Aucun groupe pour le moment.":["No group yet.", "لا توجد مجموعة بعد."],"Créer un groupe pour commencer":["Create a group to start", "أنشئ مجموعة للبدء"],"Jouer":["Play", "العب"],"Journal : ajouter le score d’une partie":["Journal: add a game score", "السجل: إضافة نتيجة مباراة"],"Créer un championnat":["Create a championship", "إنشاء بطولة"],"📝 Journal":["📝 Journal", "📝 السجل"],"Saisir un score":["Enter a score", "إدخال نتيجة"],"Changer de thème":["Change theme","تغيير المظهر"],"Son":["Sound","الصوت"],"Musique d’ambiance":["Ambient music","موسيقى الأجواء"],"Résultat publié : visible par le public.":["Result published: visible to the public.","تم نشر النتيجة: مرئية للعموم."],"Résultat non publié : reste privé.":["Result not published: stays private.","النتيجة غير منشورة: تبقى خاصة."],"Publier le résultat pour le public ?":["Publish the result for the public?","هل تريد نشر النتيجة للعموم؟"],"Publier le résultat":["Publish result","نشر النتيجة"],"Retirer la publication":["Unpublish","إلغاء النشر"],"Ne pas publier":["Don't publish","عدم النشر"],"Le créateur décide de publier le résultat.":["The creator decides whether to publish the result publicly.","المنشئ يقرر نشر النتيجة للعموم."],"Partie privée":["Private game","لعبة خاصة"],"Seul le créateur peut publier les résultats":["Only the creator can publish results","المنشئ وحده يمكنه نشر النتائج"],"Rien à publier":["Nothing to publish","لا شيء للنشر"],"Clôturer la salle":["Close the room","إغلاق الغرفة"],"Clôturer la salle ? La partie sera supprimée pour tous les joueurs.":["Close the room? The game will be deleted for all players.","إغلاق الغرفة؟ ستُحذف اللعبة لجميع اللاعبين."],"Salle clôturée.":["Room closed.","تم إغلاق الغرفة."],"Seul le créateur peut clôturer la salle":["Only the creator can close the room","المنشئ وحده يمكنه إغلاق الغرفة"],"Menu":["Menu","القائمة"],"Équipe A":["Team A","الفريق أ"],"Équipe B":["Team B","الفريق ب"],
"(moi)":["(me)","(أنا)"],"{n} dominos":["{n} dominoes","{n} قطعة"],"{n} pts":["{n} pts","{n} نقطة"],
"Équipe A : {a} · Équipe B : {b} (objectif {n})":["Team A: {a} · Team B: {b} (target {n})","الفريق أ: {a} · الفريق ب: {b} (الهدف {n})"],
"Partage ce code :":["Share this code:","شارك هذا الرمز:"],
"Par équipes (sièges 1+3 contre 2+4)":["Teams (seats 1+3 vs 2+4)","فرق (المقعدان 1+3 ضد 2+4)"],
"bloqué":["blocked","مغلق"],"avec pioche":["with drawing","مع السحب"],"{n} points":["{n} points","{n} نقطة"],
"{a}/{b} joueurs":["{a}/{b} players","{a}/{b} لاعبين"],"Lancer la partie":["Start the game","ابدأ اللعبة"],
"En attente de l’hôte…":["Waiting for the host…","في انتظار المضيف…"],"Table vide":["Empty table","الطاولة فارغة"],
"À toi de jouer":["Your turn","دورك"],"Tour de {n}":["{n}'s turn","دور {n}"],"pioche : {n}":["boneyard: {n}","المخزون: {n}"],
"bouts ouverts : {a} et {b}":["open ends: {a} and {b}","الطرفان المفتوحان: {a} و{b}"],
"Ta main : {n} dominos.":["Your hand: {n} dominoes.","يدك: {n} قطعة."],
"Clique sur un domino doré pour le poser.":["Click a golden domino to play it.","اضغط على قطعة ذهبية لتلعبها."],
"Aucun coup possible : clique sur « Piocher ».":["No move possible: click “Draw”.","لا توجد حركة ممكنة: اضغط «اسحب»."],
"Aucun coup possible : clique sur « Passer ».":["No move possible: click “Pass”.","لا توجد حركة ممكنة: اضغط «مرّر»."],
"Côté gauche ({n})":["Left side ({n})","الجهة اليسرى ({n})"],"Côté droit ({n})":["Right side ({n})","الجهة اليمنى ({n})"],
"Piocher":["Draw","اسحب"],"Passer":["Pass","مرّر"],"a posé":["played","لعب"],"a pioché":["drew","سحب"],"passe":["passed","مرّر"],
"Égalité, personne ne marque.":["Tie, nobody scores.","تعادل، لا أحد يسجّل."],
"{n} gagne la manche : +{p} points":["{n} wins the round: +{p} points","{n} يفوز بالجولة: +{p} نقطة"],
"(partie bloquée)":["(blocked game)","(لعبة مغلقة)"],"Partie terminée : {n} gagne":["Game over: {n} wins","انتهت اللعبة: {n} يفوز"],
"Manche terminée":["Round over","انتهت الجولة"],"aucun":["none","لا شيء"],"Manche suivante":["Next round","الجولة التالية"],
"Non connecté":["Not signed in","لم يتم تسجيل الدخول"],"Salle introuvable":["Room not found","الغرفة غير موجودة"],
"Partie déjà commencée":["Game already started","اللعبة بدأت بالفعل"],"Salle pleine":["Room is full","الغرفة ممتلئة"],
"Il faut 4 joueurs pour jouer par équipes":["You need 4 players for team play","تحتاج إلى 4 لاعبين للعب بالفرق"],
"Il faut au moins 2 joueurs":["At least 2 players are needed","يلزم لاعبان على الأقل"],
"Manche non terminée":["Round not finished","الجولة لم تنتهِ"],"Pas de manche en cours":["No round in progress","لا توجد جولة جارية"],
"Ce n'est pas ton tour":["It's not your turn","ليس دورك"],"Coup illégal":["Illegal move","حركة غير مسموحة"],
"Pioche impossible":["Cannot draw","لا يمكن السحب"],"Tu as un coup à jouer":["You have a move to play","لديك حركة ممكنة"],
"Tu dois piocher":["You must draw","يجب أن تسحب"],"Seul l'hôte peut lancer la partie":["Only the host can start the game","المضيف وحده يمكنه بدء اللعبة"],
"Tu ne joues pas dans cette salle":["You're not playing in this room","أنت لا تلعب في هذه الغرفة"],
"Connexion Google refusée":["Google sign-in refused","تم رفض الدخول عبر جوجل"],
"Création impossible, réessaie":["Could not create, try again","تعذّر الإنشاء، حاول مجددًا"],
"Ce championnat est clos":["This championship is closed","هذه البطولة مغلقة"],"Groupe introuvable":["Group not found","المجموعة غير موجودة"],
"Donne un nom au groupe":["Give the group a name","أعطِ المجموعة اسمًا"],"Nom manquant":["Name missing","الاسم مفقود"],
"Tu ne fais pas partie de ce groupe":["You're not in this group","لست عضوًا في هذه المجموعة"],
"Réservé à l'admin du groupe":["Group admin only","مخصّص لمشرف المجموعة"],"Championnat introuvable":["Championship not found","البطولة غير موجودة"],
"Il faut 4 joueurs différents":["You need 4 different players","يلزم 4 لاعبين مختلفين"],
"Joueur inconnu dans ce groupe":["Unknown player in this group","لاعب غير معروف في هذه المجموعة"],
"Le gagnant doit atteindre {n} points":["The winner must reach {n} points","يجب أن يبلغ الفائز {n} نقطة"],
"Partie introuvable":["Game not found","اللعبة غير موجودة"],"Championnat inconnu":["Unknown championship","بطولة غير معروفة"],
"Lien invalide":["Invalid link","رابط غير صالح"],"Action inconnue":["Unknown action","إجراء غير معروف"],"Erreur":["Error","خطأ"],
"Connecte-toi d’abord sur":["Sign in first on","سجّل الدخول أولًا في"],"la page du jeu":["the game page","صفحة اللعبة"],
"Mes groupes":["My groups","مجموعاتي"],"Retour au jeu":["Back to the game","العودة إلى اللعبة"],
"Aucun groupe pour le moment.":["No groups yet.","لا توجد مجموعات بعد."],"Créer un groupe":["Create a group","إنشاء مجموعة"],
"Nom du groupe":["Group name","اسم المجموعة"],"Créer":["Create","إنشاء"],"Rejoindre un groupe":["Join a group","الانضمام إلى مجموعة"],
"Code du groupe":["Group code","رمز المجموعة"],"Toutes les saisons":["All seasons","كل المواسم"],"clos":["closed","مغلقة"],
"Nouveau championnat":["New championship","بطولة جديدة"],"Clore":["Close","إغلاق"],"Rouvrir":["Reopen","إعادة الفتح"],
"Classement":["Ranking","الترتيب"],"Duos":["Duos","الثنائيات"],"Parties":["Games","المباريات"],"Membres":["Members","الأعضاء"],
"Joueur":["Player","اللاعب"],"J":["P","ل"],"V":["W","ف"],"D":["L","خ"],"Série":["Streak","السلسلة"],"Duo":["Duo","الثنائي"],
"Pas encore de partie.":["No games yet.","لا توجد مباريات بعد."],"Ajouter une partie":["Add a game","إضافة مباراة"],
"Pts":["Pts","نقاط"],"Enregistrer":["Save","حفظ"],
"Le gagnant doit atteindre {n} points.":["The winner must reach {n} points.","يجب أن يبلغ الفائز {n} نقطة."],
"Choisis un championnat pour ajouter une partie.":["Pick a championship to add a game.","اختر بطولة لإضافة مباراة."],
"site":["site","الموقع"],"saisie":["manual","يدوي"],"Supprimer":["Delete","حذف"],"Aucune partie.":["No games.","لا توجد مباريات."],
"admin":["admin","مشرف"],"invité":["guest","ضيف"],"compte":["account","حساب"],
"Code pour rejoindre :":["Code to join:","رمز الانضمام:"],"Nom d’un joueur sans compte":["Name of a player without an account","اسم لاعب بدون حساب"],
"Ajouter":["Add","إضافة"],"Lien public des statistiques (lecture seule) :":["Public statistics link (read-only):","الرابط العام للإحصائيات (للقراءة فقط):"],
"Statistiques en lecture seule":["Read-only statistics","إحصائيات للقراءة فقط"],"Nom du championnat":["Championship name","اسم البطولة"],
"Points pour gagner une partie":["Points to win a game","النقاط اللازمة للفوز بمباراة"],
"Supprimer cette partie ?":["Delete this game?","حذف هذه المباراة؟"],
"Bonne partie !":["Good game!","لعبة موفقة!"],"Bien joué !":["Well played!","أحسنت!"],"Dépêche-toi 😄":["Hurry up 😄","أسرع 😄"],
"Bonne chance !":["Good luck!","حظًا موفقًا!"],"Oups…":["Oops…","عفوًا…"],"Quelle chance !":["So lucky!","يا لك من محظوظ!"],
"Revanche ?":["Rematch?","هل نعيد اللعب؟"],"Merci !":["Thanks!","شكرًا!"],"Je passe…":["I pass…","أمرّر…"],
"Attention, je vais finir !":["Careful, I'm about to finish!","انتبه، سأنهي قريبًا!"],
"Chat rapide":["Quick chat","دردشة سريعة"],"Aucun message":["No messages","لا توجد رسائل"],
"Message invalide":["Invalid message","رسالة غير صالحة"],"Trop vite, attends un instant":["Too fast, wait a moment","بسرعة كبيرة، انتظر لحظة"],
"Vocal":["Voice","الصوت"],"Rejoindre le vocal":["Join voice chat","انضم إلى الدردشة الصوتية"],"Quitter le vocal":["Leave voice chat","غادر الدردشة الصوتية"],
"Couper mon micro":["Mute my mic","كتم الميكروفون"],"Activer mon micro":["Unmute my mic","تشغيل الميكروفون"],
"Micro refusé ou indisponible":["Microphone denied or unavailable","الميكروفون مرفوض أو غير متاح"],
"connecté":["connected","متصل"],"connexion…":["connecting…","جارٍ الاتصال…"],"Couper":["Mute","كتم"],"Rétablir":["Unmute","إلغاء الكتم"],
"Personne d’autre dans le vocal.":["No one else in voice chat.","لا أحد آخر في الدردشة الصوتية."],
"Historique des parties":["Game history","سجل المباريات"],
"Revois tes parties comme un replay, de x1 à x16.":["Watch your games as a replay, from x1 to x16.","شاهد مبارياتك كإعادة، من x1 إلى x16."],
"Voir l’historique":["View history","عرض السجل"],"Aucune partie enregistrée.":["No recorded games.","لا توجد مباريات مسجّلة."],
"Revoir":["Replay","إعادة المشاهدة"],"Revoir la partie":["Watch the replay","شاهد الإعادة"],"Solo (bots)":["Solo (bots)","فردي (روبوتات)"],
"Vainqueur":["Winner","الفائز"],"{n} manches":["{n} rounds","{n} جولات"],"Lecture":["Play","تشغيل"],"Pause":["Pause","إيقاف مؤقت"],
"Vitesse":["Speed","السرعة"],"Distribution":["Dealing","التوزيع"],"Manche {a}/{b}":["Round {a}/{b}","الجولة {a}/{b}"],
"Voir les mains":["Show hands","إظهار القطع"],"Retour à l’historique":["Back to history","العودة إلى السجل"],
"Manche précédente":["Previous round","الجولة السابقة"],"Partie du {d}":["Game of {d}","مباراة {d}"],
"Aide":["Help","مساعدة"],"Aide : comment jouer":["Help: how to play","المساعدة: كيف تلعب"]};
const H={
fr:[["But du jeu","Être le premier à poser tous tes dominos. Chaque domino se pose contre un bout ouvert qui porte le même nombre de points."],
["Poser un domino","À ton tour, clique sur un domino doré : il est jouable. S’il peut aller des deux côtés, choisis « Côté gauche » ou « Côté droit ». Les deux bouts ouverts sont indiqués sous la table."],
["Piocher ou passer","Sans coup possible : avec la règle « Avec pioche », clique sur « Piocher » jusqu’à pouvoir jouer (ta main peut alors dépasser 7 dominos). Quand la pioche est vide, ou avec la règle « Bloqué », clique sur « Passer »."],
["Fin d’une manche","La manche s’arrête quand un joueur n’a plus de domino, ou quand tout le monde passe (partie bloquée). Le gagnant marque les points restants chez ses adversaires. Si la partie est bloquée, la plus petite main gagne ; en cas d’égalité, personne ne marque."],
["Par équipes","Les sièges 1 et 3 jouent contre les sièges 2 et 4 : ton partenaire est en face de toi. Les points vont à l’équipe."],
["Contre les bots","Dans « Jouer contre des bots », choisis le format et la règle : la partie démarre tout de suite."],
["Parties en ligne","Crée une salle, partage le code à tes amis, puis lance la partie quand tout le monde est arrivé. « Mes parties » te permet de reprendre une partie en cours."],
["Championnats","Dans « Groupes et championnats », crée un groupe, ajoute des joueurs (même sans compte) et enregistre les parties. Une partie est gagnée à 100 points (réglable). Victoire = 1 point, défaite = 0. Un lien public permet aux fans de suivre les statistiques."],
["Historique et replay","Chaque partie terminée est enregistrée. Dans « Historique des parties », clique sur « Revoir » pour rejouer la partie coup par coup : lecture, pause, vitesse de x0,5 à x16, curseur et saut de manche. Tu vois les mains de tous les joueurs."],
["Chat et vocal","Dans une partie, touche un message rapide pour l’envoyer à tous les joueurs. Dès qu’il y a plusieurs joueurs dans la salle, le vocal se connecte tout seul : tout le monde s’entend (le navigateur te demande d’autoriser le micro). Tu peux couper ton micro (🎤), couper un joueur (🔊) ou quitter le vocal (✖) ; si tu quittes, tu n’es plus rejoint automatiquement."],
["Thème et langue","En haut du menu : « Bois sculpté » ou « Ivoire classique ». En bas à droite de la page : la langue (français, anglais, arabe) et la bascule mode clair / sombre."]],
en:[["Goal","Be the first to play all your dominoes. Each domino goes next to an open end showing the same number of pips."],
["Playing a domino","On your turn, click a golden domino: it can be played. If it fits on both sides, choose “Left side” or “Right side”. Both open ends are shown under the table."],
["Drawing or passing","No move? With the “With drawing” rule, click “Draw” until you can play (your hand may grow beyond 7). When the boneyard is empty, or with the “Blocked” rule, click “Pass”."],
["End of a round","A round ends when a player has no dominoes left, or when everyone passes (blocked game). The winner scores the pips left in the opponents’ hands. In a blocked game the lowest hand wins; on a tie nobody scores."],
["Teams","Seats 1 and 3 play against seats 2 and 4: your partner sits opposite you. Points go to the team."],
["Against bots","In “Play against bots”, pick the format and the rule: the game starts right away."],
["Online games","Create a room, share the code with your friends, then start the game once everyone has joined. “My games” lets you resume a game in progress."],
["Championships","In “Groups and championships”, create a group, add players (even without an account) and record games. A game is won at 100 points (adjustable). Win = 1 point, loss = 0. A public link lets fans follow the statistics."],
["History and replay","Every finished game is recorded. In “Game history”, click “Replay” to watch the game move by move: play, pause, speed from x0.5 to x16, a slider and round jumps. You see every player’s hand."],
["Chat and voice","In a game, tap a quick message to send it to every player. As soon as there are several players in the room, voice connects by itself: everyone can hear each other (your browser asks you to allow the microphone). You can mute your mic (🎤), mute a player (🔊) or leave voice (✖); if you leave, you are no longer joined automatically."],
["Theme and language","Top of the menu: “Carved wood” or “Classic ivory”. Bottom right of the page: the language (French, English, Arabic) and the light / dark switch."]],
ar:[["هدف اللعبة","أن تكون أول من يضع كل قطعه. توضع كل قطعة بجانب طرف مفتوح يحمل العدد نفسه من النقاط."],
["وضع قطعة","في دورك اضغط على قطعة ذهبية: إنها قابلة للعب. إذا كان يمكن وضعها من الجهتين فاختر «الجهة اليسرى» أو «الجهة اليمنى». الطرفان المفتوحان مذكوران تحت الطاولة."],
["السحب أو التمرير","إذا لم تكن لديك حركة: في قاعدة «مع السحب» اضغط «اسحب» حتى تتمكن من اللعب (قد يتجاوز عدد قطعك 7). عندما ينفد المخزون، أو في قاعدة «مغلق»، اضغط «مرّر»."],
["نهاية الجولة","تنتهي الجولة عندما يتخلص لاعب من كل قطعه، أو عندما يمرّر الجميع (لعبة مغلقة). يسجّل الفائز النقاط المتبقية عند خصومه. في اللعبة المغلقة يفوز صاحب أصغر مجموع نقاط؛ وعند التعادل لا يسجّل أحد."],
["اللعب بالفرق","المقعدان 1 و3 يلعبان ضد المقعدين 2 و4: شريكك يجلس أمامك. تذهب النقاط إلى الفريق."],
["ضد الروبوتات","في «العب ضد الروبوتات» اختر النمط والقاعدة فتبدأ اللعبة فورًا."],
["اللعب عبر الإنترنت","أنشئ غرفة وشارك الرمز مع أصدقائك، ثم ابدأ اللعبة عندما يصل الجميع. من «ألعابي» يمكنك متابعة لعبة جارية."],
["البطولات","في «المجموعات والبطولات» أنشئ مجموعة وأضف لاعبين (حتى بدون حساب) وسجّل المباريات. تُحسم المباراة عند 100 نقطة (قابلة للتعديل). الفوز = نقطة واحدة والخسارة = 0. رابط عام يتيح للمشجعين متابعة الإحصائيات."],
["السجل والإعادة","تُسجَّل كل مباراة منتهية. في «سجل المباريات» اضغط «إعادة المشاهدة» لتشاهد المباراة حركة بحركة: تشغيل، إيقاف مؤقت، سرعة من x0.5 إلى x16، شريط تمرير وانتقال بين الجولات. ترى قطع جميع اللاعبين."],
["الدردشة والصوت","في اللعبة اضغط رسالة سريعة لإرسالها إلى كل اللاعبين. بمجرد وجود عدة لاعبين في الغرفة يتصل الصوت تلقائياً: يسمع الجميع بعضهم (يطلب المتصفح إذن الميكروفون). يمكنك كتم ميكروفونك (🎤) أو كتم لاعب (🔊) أو مغادرة الصوت (✖)؛ وإن غادرت فلن تنضم تلقائياً بعد ذلك."],
["المظهر واللغة","أعلى القائمة: «خشب منحوت» أو «عاج كلاسيكي». أسفل الصفحة على اليمين: اللغة (الفرنسية أو الإنجليزية أو العربية) وزر الوضع الفاتح/الداكن."]]};
let L='fr';try{L=localStorage.getItem('dom-lang')||localStorage.getItem('lang')||''}catch(e){}
if(!H[L]){const n=(navigator.language||'fr').slice(0,2);L=H[n]?n:'fr'}
window.LANG=()=>L;
window.tr=function(k,p){
 const m=/^Le gagnant doit atteindre (\d+) points$/.exec(k);if(m)return window.tr('Le gagnant doit atteindre {n} points',{n:m[1]});
 let v=k;if(L!=='fr'&&D[k])v=D[k][L==='en'?0:1];
 if(p)for(const x in p)v=v.split('{'+x+'}').join(p[x]);return v};
window.applyStatic=function(){
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
 const ns=[];while(w.nextNode())ns.push(w.currentNode);
 ns.forEach(n=>{if(n._fr===undefined)n._fr=n.nodeValue;const k=n._fr.trim();if(k&&D[k])n.nodeValue=n._fr.replace(k,window.tr(k))});
 document.querySelectorAll('[placeholder]').forEach(e=>{if(e._ph===undefined)e._ph=e.getAttribute('placeholder');e.setAttribute('placeholder',window.tr(e._ph))})};
const CSS=`main{padding-top:3.4rem}
#ibar{position:fixed;top:.6rem;inset-inline-end:.7rem;z-index:60;display:flex;gap:.3rem;background:#1a1009dd;border:1px solid #c9964a55;border-radius:999px;padding:.25rem;backdrop-filter:blur(4px)}
#ibar button:not(.bi-pill){background:transparent;color:#f1e6d0;border:0;border-radius:999px;padding:.3rem .65rem;font-weight:600;cursor:pointer}
#ibar button.on,#ibar #ihelp{background:#d3a24f;color:#2a1808}#ibar #ihelp{width:2rem;padding:.3rem 0}
.table,.hand,.tiles{direction:ltr}
[dir=rtl] th,[dir=rtl] td{text-align:right}[dir=rtl] td.n,[dir=rtl] th.n{text-align:left}
html[lang=ar] .lbl{letter-spacing:0;text-transform:none}html[lang=ar] .codein{letter-spacing:0}
dialog#help{padding:0;border:1px solid #c9964a88;border-radius:16px;background:#1d120a;color:#f1e6d0;width:min(680px,94vw);max-height:86vh}
dialog#help::backdrop{background:#000b}#help .hin{padding:1.2rem 1.4rem}#help .hh{display:flex;justify-content:space-between;align-items:center;gap:1rem}
#help h3{color:#d3a24f;margin:1.1rem 0 .2rem;font-family:Georgia,serif}#help p{margin:0;line-height:1.55}`;
function fill(){document.getElementById('htitle').textContent=window.tr('Aide : comment jouer');
 document.getElementById('hbody').innerHTML=H[L].map(([a,b])=>`<h3>${a}</h3><p>${b}</p>`).join('')}
function setLang(l,first){if(!H[l])return;L=l;try{localStorage.setItem('lang',l);localStorage.setItem('dom-lang',l)}catch(e){}
 document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';
 document.getElementById('ihelp').title=window.tr('Aide');fill();window.applyStatic();
 if(!first)document.dispatchEvent(new Event('langchange'))}
function init(){
 const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 const bar=document.createElement('div');bar.id='ibar';
 bar.innerHTML='<button id="ihelp" aria-label="Aide">?</button>';
 document.body.appendChild(bar);
 const d=document.createElement('dialog');d.id='help';
 d.innerHTML='<div class="hin"><div class="hh"><h2 id="htitle" style="margin:0"></h2><button class="alt" id="hx" aria-label="Fermer">✕</button></div><div id="hbody"></div></div>';
 document.body.appendChild(d);
 d.addEventListener('click',e=>{if(e.target===d||e.target.id==='hx')d.close()});
 bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;d.showModal()});
  setLang(L,true);window.setLang=l=>setLang(l)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
