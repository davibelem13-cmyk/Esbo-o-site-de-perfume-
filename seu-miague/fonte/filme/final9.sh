cd /home/user/b/v3; O=$(python3 -c "print(*[i*1.5 for p in ([i for i in range(160) if i%8==0]+[159],[i for i in range(160) if i%8==4],[i for i in range(160) if i%4==2],[i for i in range(159) if i%2]) for i in p])")
../v/bin/python foto9.py cel fs_cel 3 100 $O > cels.log 2>&1 & ../v/bin/python foto9.py pc fs_pc 3 100 $O > pcs.log 2>&1 & wait
