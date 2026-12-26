// Times are epoch milliseconds. Negative values are terminal states.
export function schedule(now:f64,delay:i32,period:i32,pending:i32):f64 {
 if(pending>=32 || delay<0 || delay>43200 || (period!=0 && (period<60 || period>43200))) return -1
 return now+delay*60000.0
}
export function next(now:f64,period:i32,failures:i32):f64 {
 if(failures>=3) return -2
 if(failures>0) return now+60000.0*(failures==1?1:5)
 return period==0?-1:now+period*60000.0
}
export function choose(best:f64,due:f64,now:f64):bool {
 return due>=0 && due<=now && (best<0 || due<best)
}
