# Independent R reference for synthetic demonstration only. Not part of web runtime.
set.seed(530727)
n <- 100000L
weight <- 80
tbw <- rnorm(n, 2.447 - 0.09516*40 + 0.1074*175 + 0.3362*weight, 3.78)
blood <- rnorm(n,78.18,1.09)*1.055
rho <- (tbw/weight)/(blood/100)
beta <- rgamma(n,shape=14.44,rate=0.76)
# Inputs: 12 US fl oz 5%, 5 US fl oz 12%, 12 US fl oz 5%.
events <- data.frame(start=c(0,45,105),duration=rep(30,3),volume=c(12,5,12)*29.5735,abv=c(5,12,5))
times <- sort(unique(c(seq(0,480,by=5),events$start,events$start+events$duration)))
bac <- numeric(n)
out <- data.frame(elapsed_minutes=times,median_g_dl=0,lower=0,upper=0)
library(HDInterval)
for(k in 2:length(times)){
 a <- times[k-1];b <- times[k];dt <- b-a
 grams <- sum(with(events,volume*abv/100*.789/duration*pmax(0,pmin(b,start+duration)-pmax(a,start))))
 bac <- bac+grams/(weight*rho)-.01*beta*dt/60
 out[k,2:4] <- c(median(bac/10),hdi(bac/10))
}
print(c(beta_mean=mean(beta),beta_sd=sd(beta),rho_median=median(rho)))
print(out[out$elapsed_minutes %in% c(0,30,45,75,105,135,480),])
